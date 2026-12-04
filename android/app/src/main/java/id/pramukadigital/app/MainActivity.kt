package id.pramukadigital.app

import android.annotation.SuppressLint
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.view.Gravity
import android.view.View
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.webkit.WebViewAssetLoader
import com.google.android.gms.ads.AdListener
import com.google.android.gms.ads.AdRequest
import com.google.android.gms.ads.AdSize
import com.google.android.gms.ads.AdView
import com.google.android.gms.ads.LoadAdError
import com.google.android.gms.ads.MobileAds

class MainActivity : AppCompatActivity() {

    private lateinit var mainWebView: WebView
    private lateinit var adBannerContainer: FrameLayout
    private lateinit var adBannerDivider: View

    private var bannerAdView: AdView? = null
    private var isBannerLoaded = false
    private var isBannerHiddenByApp = false

    companion object {
        private const val INTERNAL_ASSET_HOST = "appassets.androidplatform.net"
        private const val WRAPPER_UA_MARKER = "PramukaWrapperAdMob"

        private val BLOCKED_REDIRECT_KEYWORDS = listOf(
            "popunder",
            "pop-under",
            "smartlink",
            "directlink",
            "direct-link",
            "interstitial",
            "abscloud.org"
        )
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        mainWebView = findViewById(R.id.mainWebView)
        adBannerContainer = findViewById(R.id.adBannerContainer)
        adBannerDivider = findViewById(R.id.adBannerDivider)

        setupWebView()
        setupSingleBottomAdMobBanner()
        setupBackNavigation()
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun setupWebView() {
        val assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        mainWebView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            // Cegah pop-under dan jendela popup otomatis
            setSupportMultipleWindows(false)
            javaScriptCanOpenWindowsAutomatically = false
            // Tandai WebView agar banner web (Adsterra) otomatis nonaktif
            userAgentString = "$userAgentString $WRAPPER_UA_MARKER"
        }

        mainWebView.addJavascriptInterface(AdMobWebBridge(), "PramukaAdMob")

        mainWebView.webChromeClient = object : WebChromeClient() {
            override fun onCreateWindow(
                view: WebView?,
                isDialog: Boolean,
                isUserGesture: Boolean,
                resultMsg: android.os.Message?
            ): Boolean {
                // Tolak seluruh pembukaan window baru / pop-under
                return false
            }
        }

        mainWebView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(
                view: WebView,
                request: WebResourceRequest
            ) = assetLoader.shouldInterceptRequest(request.url)

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                view?.evaluateJavascript("window.__PRAMUKA_ADMOB_ACTIVE__ = true;", null)
            }

            override fun shouldOverrideUrlLoading(
                view: WebView,
                request: WebResourceRequest
            ): Boolean {
                val url = request.url ?: return true
                val urlString = url.toString().lowercase()

                // 1. Blokir pengalihan otomatis / skrip iklan agresif
                if (BLOCKED_REDIRECT_KEYWORDS.any { urlString.contains(it) }) {
                    return true
                }

                // 2. Tetap buka rute aplikasi internal di dalam WebView
                val host = url.host?.lowercase().orEmpty()
                if (host == INTERNAL_ASSET_HOST || host == "localhost" || host == "127.0.0.1") {
                    return false
                }

                // 3. Cegah lompat keluar aplikasi tanpa klik eksplisit pengguna
                if (!request.hasGesture()) {
                    return true
                }

                // 4. Buka tautan eksternal sah (misal Berita Pramuka di Google) dengan aman
                if (url.scheme == "https") {
                    try {
                        startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url.toString())))
                    } catch (_: Exception) {
                        // Abaikan bila tidak ada browser tersedia
                    }
                }
                return true
            }
        }

        mainWebView.loadUrl("https://$INTERNAL_ASSET_HOST/assets/index.html")
    }

    private fun setupSingleBottomAdMobBanner() {
        // Sembunyikan wadah banner secara aman sampai iklan benar-benar berhasil dimuat
        hideBannerContainer()

        MobileAds.initialize(this) {
            // Hanya buat SATU instance AdView berukuran standar BANNER (320x50)
            if (bannerAdView != null || isFinishing || isDestroyed) return@initialize

            val adView = AdView(this).apply {
                setAdSize(AdSize.BANNER)
                adUnitId = getString(R.string.admob_banner_unit_id)
                adListener = object : AdListener() {
                    override fun onAdLoaded() {
                        isBannerLoaded = true
                        updateBannerVisibility()
                    }

                    override fun onAdFailedToLoad(adError: LoadAdError) {
                        // Jika unit masih dalam peninjauan, offline, atau gagal muat: sembunyikan tanpa error
                        isBannerLoaded = false
                        hideBannerContainer()
                    }
                }
            }

            val params = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.WRAP_CONTENT,
                FrameLayout.LayoutParams.WRAP_CONTENT,
                Gravity.CENTER
            )
            adBannerContainer.removeAllViews()
            adBannerContainer.addView(adView, params)
            bannerAdView = adView

            adView.loadAd(AdRequest.Builder().build())
        }
    }

    private fun updateBannerVisibility() {
        val shouldShow = isBannerLoaded && !isBannerHiddenByApp
        val visibility = if (shouldShow) View.VISIBLE else View.GONE
        adBannerContainer.visibility = visibility
        adBannerDivider.visibility = visibility
    }

    private fun hideBannerContainer() {
        adBannerContainer.visibility = View.GONE
        adBannerDivider.visibility = View.GONE
    }

    private fun setupBackNavigation() {
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (mainWebView.canGoBack()) {
                    mainWebView.goBack()
                } else {
                    finish()
                }
            }
        })
    }

    inner class AdMobWebBridge {
        @JavascriptInterface
        fun showBanner(
            unitId: String?,
            position: String?,
            width: Int,
            height: Int
        ) {
            runOnUiThread {
                isBannerHiddenByApp = false
                updateBannerVisibility()
            }
        }

        @JavascriptInterface
        fun hideBanner() {
            runOnUiThread {
                isBannerHiddenByApp = true
                hideBannerContainer()
            }
        }
    }

    override fun onPause() {
        bannerAdView?.pause()
        mainWebView.onPause()
        super.onPause()
    }

    override fun onResume() {
        super.onResume()
        mainWebView.onResume()
        bannerAdView?.resume()
    }

    override fun onDestroy() {
        bannerAdView?.destroy()
        bannerAdView = null
        mainWebView.destroy()
        super.onDestroy()
    }
}
