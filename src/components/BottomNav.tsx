import { BookOpen, CalendarDays, Compass, Home, User } from 'lucide-react';
import { ComponentType } from 'react';
import { TabKey } from '../types/scout';

interface BottomNavProps {
  activeTab: TabKey;
  isInstitutionMode?: boolean;
  onSelectTab: (tab: TabKey) => void;
}

interface NavItemConfig {
  id: TabKey;
  label: string;
  icon: ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItemConfig[] = [
  { id: 'beranda', label: 'Beranda', icon: Home },
  { id: 'kegiatan', label: 'Kegiatan', icon: CalendarDays },
  { id: 'lab', label: 'Lab', icon: Compass },
  { id: 'materi', label: 'Materi', icon: BookOpen },
  { id: 'profil', label: 'Profil', icon: User },
];

export function BottomNav({
  activeTab,
  isInstitutionMode = false,
  onSelectTab,
}: BottomNavProps) {
  return (
    <nav
      aria-label="Navigasi utama"
      className={`fixed bottom-0 left-0 right-0 z-40 h-16 backdrop-blur-md border-t transition-colors ${
        isInstitutionMode
          ? 'bg-[#FFFDF9]/95 dark:bg-[#221512]/95 border-[#F59E0B]/35 dark:border-[#5E3B2E]'
          : 'bg-white/95 dark:bg-[#221814]/95 border-[#A1887F]/30 dark:border-[#3E2D26]'
      }`}
    >
      <div className="max-w-3xl mx-auto h-full grid grid-cols-5 items-center px-1 sm:px-4">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`min-h-[44px] h-full flex flex-col items-center justify-center gap-1 px-1 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#4E342E] ${
                isActive
                  ? isInstitutionMode
                    ? 'text-[#C62828] dark:text-[#FBBF24] font-semibold'
                    : 'text-[#4E342E] dark:text-[#F5EFE8] font-semibold'
                  : 'text-[#4E342E]/60 dark:text-[#B8A39B] hover:text-[#4E342E] dark:hover:text-[#FAF8F5] font-medium'
              }`}
            >
              <Icon
                className={`w-5 h-5 transition-transform duration-150 ${
                  isActive ? 'scale-105 stroke-[2.25]' : 'stroke-[1.75]'
                }`}
                aria-hidden="true"
              />
              <span className="text-[11px] leading-none tracking-tight whitespace-nowrap shrink-0">
                {item.label}
              </span>
              <span
                aria-hidden="true"
                className={`h-0.5 w-6 rounded-full transition-opacity duration-150 ${
                  isActive
                    ? isInstitutionMode
                      ? 'bg-[#C62828] dark:bg-[#FBBF24] opacity-100'
                      : 'bg-[#4E342E] dark:bg-[#D7B38C] opacity-100'
                    : 'opacity-0'
                }`}
              />
            </button>
          );
        })}
      </div>
    </nav>
  );
}
