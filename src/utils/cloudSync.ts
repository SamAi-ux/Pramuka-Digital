import { signInWithPopup, signOut, User as FirebaseUser } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import {
  ChatMessage,
  InstitutionConfig,
  KegiatanItem,
  LabTaskItem,
  MateriFolder,
  MateriItem,
  UserProfile,
} from '../types/scout';
import { computePassHash, normalizePinAkses } from './institutionAuth';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'arifwir6@gmail.com';

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

function sanitizeMateriList(list: MateriItem[]): MateriItem[] {
  return list.slice(0, 100).map((item) => {
    const cleaned = stripUndefinedDeep({
      ...item,
      contentHtml: item.contentHtml ? item.contentHtml.slice(0, 60000) : undefined,
      fileMeta: item.fileMeta
        ? {
            ...item.fileMeta,
            previewText: item.fileMeta.previewText
              ? item.fileMeta.previewText.slice(0, 20000)
              : undefined,
          }
        : undefined,
    });
    return cleaned;
  });
}

function sanitizeKegiatanList(list: KegiatanItem[]): KegiatanItem[] {
  return list.slice(0, 100).map((item) =>
    stripUndefinedDeep({
      ...item,
      contentHtml: item.contentHtml ? item.contentHtml.slice(0, 40000) : undefined,
    })
  );
}

function sanitizeLabTasks(list: LabTaskItem[]): LabTaskItem[] {
  return list.slice(0, 100).map((item) =>
    stripUndefinedDeep({
      ...item,
      contentHtml: item.contentHtml ? item.contentHtml.slice(0, 40000) : undefined,
    })
  );
}

function sanitizeFolders(list: MateriFolder[]): MateriFolder[] {
  return list.slice(0, 50).map((f) => stripUndefinedDeep(f));
}

export async function signInWithGoogleFirebase(): Promise<FirebaseUser> {
  const credential = await signInWithPopup(auth, googleProvider);
  return credential.user;
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

export async function syncUserAccountToCloud(
  fbUser: FirebaseUser,
  profile: UserProfile
): Promise<void> {
  const path = `users/${fbUser.uid}`;
  try {
    const ref = doc(db, 'users', fbUser.uid);
    const existingSnap = await getDoc(ref);
    const payload = stripUndefinedDeep({
      uid: fbUser.uid,
      name: (profile.name || fbUser.displayName || 'Anggota Pramuka').slice(0, 120),
      usernameKakak: (profile.usernameKakak || '').slice(0, 80),
      email: (fbUser.email || profile.email || 'user@pramuka.id').slice(0, 160),
      tingkatan: profile.tingkatan,
      asalSekolah: (profile.asalSekolah || '').slice(0, 160),
      nomorGudep: (profile.nomorGudep || '').slice(0, 40),
      regu: (profile.regu || '').slice(0, 80),
      tahap: (profile.tahap || '').slice(0, 60),
      role: profile.role,
      createdAt: existingSnap.exists()
        ? existingSnap.data().createdAt || serverTimestamp()
        : serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await setDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncSpecialGroupToCloud(
  group: InstitutionConfig,
  foldersForGroup: MateriFolder[],
  fbUser: FirebaseUser,
  previousPassHash?: string
): Promise<string> {
  const nextPassHash = computePassHash(group.namaPramukaKhusus, group.pinAkses);
  const groupPath = `special_groups/${group.id}`;
  try {
    const groupRef = doc(db, 'special_groups', group.id);
    const passRef = doc(db, 'special_passes', nextPassHash);
    const existingGroupSnap = await getDoc(groupRef);
    const existingPassSnap = await getDoc(passRef);

    const ownerUid = existingGroupSnap.exists()
      ? (existingGroupSnap.data().ownerUid as string) || fbUser.uid
      : fbUser.uid;
    const createdAtVal = existingGroupSnap.exists()
      ? existingGroupSnap.data().createdAt || serverTimestamp()
      : serverTimestamp();
    const passCreatedAtVal = existingPassSnap.exists()
      ? existingPassSnap.data().createdAt || serverTimestamp()
      : serverTimestamp();

    const safeMateri = sanitizeMateriList(group.materi || []);
    const safeKegiatan = sanitizeKegiatanList(group.kegiatan || []);
    const safeLabTasks = sanitizeLabTasks(group.labTasks || []);
    const safeFolders = sanitizeFolders(foldersForGroup || []);
    const cleanPin = normalizePinAkses(group.pinAkses);
    const accessExpiry =
      group.accessExpiresAt ||
      new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();

    const groupDoc = stripUndefinedDeep({
      id: group.id,
      ownerUid,
      ownerEmail: (fbUser.email || '').slice(0, 160),
      namaPramukaKhusus: group.namaPramukaKhusus.trim().slice(0, 160),
      namaGudep: group.namaGudep.trim().slice(0, 160),
      nomorGudep: group.nomorGudep.trim().slice(0, 40),
      kota: group.kota.trim().slice(0, 120),
      pinAkses: cleanPin.slice(0, 64),
      passHash: nextPassHash,
      pengumumanJudul: (group.pengumumanJudul || 'Pengumuman Khusus Pembina').slice(0, 200),
      pengumumanIsi: (group.pengumumanIsi || '').slice(0, 2000),
      pengumumanExpiresAt: (group.pengumumanExpiresAt || new Date().toISOString()).slice(0, 40),
      accessExpiresAt: accessExpiry.slice(0, 40),
      materi: safeMateri,
      kegiatan: safeKegiatan,
      labTasks: safeLabTasks,
      folders: safeFolders,
      createdAt: createdAtVal,
      updatedAt: serverTimestamp(),
    });

    const passDoc = stripUndefinedDeep({
      groupId: group.id,
      ownerUid,
      namaPramukaKhusus: group.namaPramukaKhusus.trim().slice(0, 160),
      namaGudep: group.namaGudep.trim().slice(0, 160),
      nomorGudep: group.nomorGudep.trim().slice(0, 40),
      kota: group.kota.trim().slice(0, 120),
      pengumumanJudul: (group.pengumumanJudul || 'Pengumuman Khusus Pembina').slice(0, 200),
      pengumumanIsi: (group.pengumumanIsi || '').slice(0, 2000),
      pengumumanExpiresAt: (group.pengumumanExpiresAt || new Date().toISOString()).slice(0, 40),
      accessExpiresAt: accessExpiry.slice(0, 40),
      materi: safeMateri,
      kegiatan: safeKegiatan,
      labTasks: safeLabTasks,
      folders: safeFolders,
      createdAt: passCreatedAtVal,
      updatedAt: serverTimestamp(),
    });

    const batch = writeBatch(db);
    batch.set(groupRef, groupDoc);
    batch.set(passRef, passDoc);

    if (previousPassHash && previousPassHash !== nextPassHash) {
      batch.delete(doc(db, 'special_passes', previousPassHash));
    }

    await batch.commit();
    return nextPassHash;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, groupPath);
  }
}

export async function verifyAndFetchSpecialGroupFromCloud(
  namaPramukaKhusus: string,
  pinAkses: string,
  currentUserLabel?: string
): Promise<{
  institution: InstitutionConfig;
  folders: MateriFolder[];
  passHash: string;
} | null> {
  const passHash = computePassHash(namaPramukaKhusus, pinAkses);
  const path = `special_passes/${passHash}`;
  let data: Record<string, unknown> | null = null;
  try {
    const snap = await getDoc(doc(db, 'special_passes', passHash));
    if (!snap.exists()) {
      return null;
    }
    data = snap.data() as Record<string, unknown>;
  } catch (error) {
    // Jika offline atau jaringan sementara terputus, biar pemanggil tetap cek data lokal
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.toLowerCase().includes('offline') || msg.toLowerCase().includes('unavailable')) {
      return null;
    }
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!data) return null;

  const groupId = String(data.groupId || '');
  const institution: InstitutionConfig = {
    id: groupId,
    ownerUid: data.ownerUid ? String(data.ownerUid) : undefined,
    passHash,
    namaPramukaKhusus: String(data.namaPramukaKhusus || namaPramukaKhusus).trim(),
    namaGudep: String(data.namaGudep || 'Gugus Depan'),
    nomorGudep: String(data.nomorGudep || '00.000'),
    kota: String(data.kota || 'Indonesia'),
    pinAkses: normalizePinAkses(pinAkses),
    pengumumanJudul: String(data.pengumumanJudul || 'Pengumuman Khusus Pembina'),
    pengumumanIsi: String(data.pengumumanIsi || ''),
    pengumumanExpiresAt: String(
      data.pengumumanExpiresAt || new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
    ),
    accessExpiresAt: data.accessExpiresAt ? String(data.accessExpiresAt) : undefined,
    materi: Array.isArray(data.materi) ? (data.materi as MateriItem[]) : [],
    kegiatan: Array.isArray(data.kegiatan) ? (data.kegiatan as KegiatanItem[]) : [],
    labTasks: Array.isArray(data.labTasks) ? (data.labTasks as LabTaskItem[]) : [],
  };

  const folders = Array.isArray(data.folders)
    ? (data.folders as MateriFolder[]).map((f) => ({
        ...f,
        institutionId: f.institutionId || groupId,
      }))
    : [];

  // Daftarkan keanggotaan di subcollection jika user sedang login dengan Firebase Auth
  // agar bisa langsung ikut Live Chat cloud di kelompok ini
  const fbUser = auth.currentUser;
  if (fbUser && fbUser.emailVerified && groupId) {
    const memberPath = `special_groups/${groupId}/members/${fbUser.uid}`;
    try {
      const memberRef = doc(db, 'special_groups', groupId, 'members', fbUser.uid);
      const memberSnap = await getDoc(memberRef);
      if (!memberSnap.exists()) {
        await setDoc(memberRef, {
          uid: fbUser.uid,
          groupId,
          passHash,
          displayName: (currentUserLabel || fbUser.displayName || 'Anggota Pramuka').slice(0, 120),
          createdAt: serverTimestamp(),
        });
      }
    } catch {
      // Non-fatal: anggota tetap bisa akses konten Pramuka Khusus meski sub-registrasi chat tertunda
      console.warn('Gagal mendaftarkan keanggotaan chat cloud di', memberPath);
    }
  }

  return { institution, folders, passHash };
}

export async function fetchOwnedOrAdminGroupsFromCloud(
  fbUser: FirebaseUser
): Promise<{ institutions: InstitutionConfig[]; folders: MateriFolder[] }> {
  const path = 'special_groups';
  try {
    const isAdminUser =
      fbUser.emailVerified && fbUser.email === BOOTSTRAPPED_ADMIN_EMAIL;
    const q = isAdminUser
      ? query(collection(db, path), limit(25))
      : query(collection(db, path), where('ownerUid', '==', fbUser.uid), limit(25));

    const snap = await getDocs(q);
    const institutions: InstitutionConfig[] = [];
    const folders: MateriFolder[] = [];

    for (const docSnap of snap.docs) {
      const d = docSnap.data() as Record<string, unknown>;
      const inst: InstitutionConfig = {
        id: String(d.id || docSnap.id),
        ownerUid: d.ownerUid ? String(d.ownerUid) : undefined,
        passHash: d.passHash ? String(d.passHash) : undefined,
        namaPramukaKhusus: String(d.namaPramukaKhusus || ''),
        namaGudep: String(d.namaGudep || ''),
        nomorGudep: String(d.nomorGudep || ''),
        kota: String(d.kota || ''),
        pinAkses: String(d.pinAkses || ''),
        pengumumanJudul: String(d.pengumumanJudul || 'Pengumuman Khusus Pembina'),
        pengumumanIsi: String(d.pengumumanIsi || ''),
        pengumumanExpiresAt: String(
          d.pengumumanExpiresAt || new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
        ),
        accessExpiresAt: d.accessExpiresAt ? String(d.accessExpiresAt) : undefined,
        materi: Array.isArray(d.materi) ? (d.materi as MateriItem[]) : [],
        kegiatan: Array.isArray(d.kegiatan) ? (d.kegiatan as KegiatanItem[]) : [],
        labTasks: Array.isArray(d.labTasks) ? (d.labTasks as LabTaskItem[]) : [],
      };
      institutions.push(inst);
      if (Array.isArray(d.folders)) {
        for (const f of d.folders as MateriFolder[]) {
          folders.push({ ...f, institutionId: f.institutionId || inst.id });
        }
      }
    }
    return { institutions, folders };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function ensureGroupChatMember(
  groupId: string,
  passHash: string,
  displayName: string
): Promise<boolean> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified || !passHash) return false;
  try {
    const memberRef = doc(db, 'special_groups', groupId, 'members', fbUser.uid);
    const snap = await getDoc(memberRef);
    if (!snap.exists()) {
      await setDoc(memberRef, {
        uid: fbUser.uid,
        groupId,
        passHash,
        displayName: (displayName || fbUser.displayName || 'Anggota Pramuka').slice(0, 120),
        createdAt: serverTimestamp(),
      });
    }
    return true;
  } catch {
    return false;
  }
}

export function subscribeGroupChatMessages(
  groupId: string,
  onMessages: (msgs: ChatMessage[]) => void
): () => void {
  const fbUser = auth.currentUser;
  if (!fbUser || !groupId) return () => {};
  const path = `special_groups/${groupId}/messages`;
  const q = query(
    collection(db, 'special_groups', groupId, 'messages'),
    where('groupId', '==', groupId),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: ChatMessage[] = snap.docs.map((docSnap) => {
        const d = docSnap.data() as Record<string, unknown>;
        const createdTs = d.createdAt;
        const createdIso =
          createdTs instanceof Timestamp
            ? createdTs.toDate().toISOString()
            : typeof createdTs === 'string'
            ? createdTs
            : new Date().toISOString();
        return {
          id: String(d.id || docSnap.id),
          institutionId: groupId,
          sender: (d.sender as ChatMessage['sender']) || 'user',
          senderLabel: String(d.senderLabel || 'Anggota'),
          kind: (d.kind as ChatMessage['kind']) || 'text',
          text: d.text ? String(d.text) : undefined,
          attachmentName: d.attachmentName ? String(d.attachmentName) : undefined,
          attachmentSize: typeof d.attachmentSize === 'number' ? d.attachmentSize : undefined,
          attachmentMime: d.attachmentMime ? String(d.attachmentMime) : undefined,
          attachmentInlineUrl: d.attachmentInlineUrl
            ? String(d.attachmentInlineUrl)
            : undefined,
          audioDurationSec:
            typeof d.audioDurationSec === 'number' ? d.audioDurationSec : undefined,
          status: (d.status as ChatMessage['status']) || 'sent',
          forwardedToPembina: Boolean(d.forwardedToPembina),
          starred: Boolean(d.starred),
          downloaded: Boolean(d.downloaded),
          createdAt: createdIso,
          expiresAt: String(
            d.expiresAt || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
          ),
        };
      });
      list.sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
      onMessages(list);
    },
    (error) => {
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.toLowerCase().includes('missing or insufficient permissions')) {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    }
  );
}

export async function sendGroupChatMessageToCloud(
  groupId: string,
  msg: ChatMessage
): Promise<void> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return;
  const path = `special_groups/${groupId}/messages/${msg.id}`;
  try {
    const payload = stripUndefinedDeep({
      id: msg.id,
      groupId,
      senderUid: fbUser.uid,
      sender: msg.sender,
      senderLabel: msg.senderLabel.slice(0, 120),
      kind: msg.kind,
      text: msg.text ? msg.text.slice(0, 4000) : undefined,
      attachmentName: msg.attachmentName ? msg.attachmentName.slice(0, 200) : undefined,
      attachmentSize: msg.attachmentSize,
      attachmentMime: msg.attachmentMime ? msg.attachmentMime.slice(0, 120) : undefined,
      attachmentInlineUrl:
        msg.attachmentInlineUrl && msg.attachmentInlineUrl.length <= 240000
          ? msg.attachmentInlineUrl
          : undefined,
      audioDurationSec: msg.audioDurationSec,
      status: msg.status,
      forwardedToPembina: msg.forwardedToPembina,
      starred: msg.starred,
      downloaded: msg.downloaded,
      expiresAt: msg.expiresAt.slice(0, 40),
      createdAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'special_groups', groupId, 'messages', msg.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
