/* ============================================
   ELETRO IGUAÇU — script.js
   Lógica: menu mobile, cookies (LGPD),
   modais de privacidade e preferências,
   carregamento condicional de tags Google.
   ============================================ */

(function () {
    'use strict';

    /* ============================================
       1. CONFIGURAÇÃO
       ============================================ */
    // Substitua pelos IDs reais quando a conta estiver pronta.
    // Enquanto estiverem vazios, as tags não são carregadas.
    const CONFIG = {
        googleAdsId: '',        // ex.: 'AW-XXXXXXXXXX'
        googleAnalyticsId: '',  // ex.: 'G-XXXXXXXXXX'
        storageKey: 'eletroiguacu_cookie_consent_v1'
    };

    /* ============================================
       2. UTILITÁRIOS
       ============================================ */
    const $ = (sel) => document.querySelector(sel);
    const $$ = (sel) => document.querySelectorAll(sel);

    function getConsent() {
        try {
            const raw = localStorage.getItem(CONFIG.storageKey);
            return raw ? JSON.parse(raw) : null;
        } catch (e) {
            return null;
        }
    }

    function saveConsent(consent) {
        try {
            const payload = {
                essential: true,
                analytics: !!consent.analytics,
                ads: !!consent.ads,
                timestamp: new Date().toISOString()
            };
            localStorage.setItem(CONFIG.storageKey, JSON.stringify(payload));
            return payload;
        } catch (e) {
            console.warn('Não foi possível salvar o consentimento:', e);
            return null;
        }
    }

    /* ============================================
       3. CARREGAMENTO CONDICIONAL DE TAGS GOOGLE
       ============================================ */
    function loadGoogleTags(consent) {
        if (!consent) return;

        // Google Analytics (somente se consentido)
        if (consent.analytics && CONFIG.googleAnalyticsId && !window.__gaLoaded) {
            const gaScript = document.createElement('script');
            gaScript.async = true;
            gaScript.src = 'https://www.googletagmanager.com/gtag/js?id=' + CONFIG.googleAnalyticsId;
            document.head.appendChild(gaScript);

            window.dataLayer = window.dataLayer || [];
            window.gtag = function () { window.dataLayer.push(arguments); };
            window.gtag('js', new Date());
            window.gtag('config', CONFIG.googleAnalyticsId, { anonymize_ip: true });
            window.__gaLoaded = true;
        }

        // Google Ads (somente se consentido)
        if (consent.ads && CONFIG.googleAdsId && !window.__adsLoaded) {
            if (!window.gtag) {
                window.dataLayer = window.dataLayer || [];
                window.gtag = function () { window.dataLayer.push(arguments); };
                window.gtag('js', new Date());
            }
            window.gtag('config', CONFIG.googleAdsId);
            window.__adsLoaded = true;
        }
    }

    /* ============================================
       4. BANNER DE COOKIES
       ============================================ */
    const cookieBanner = $('#cookieBanner');
    const cookieConfigModal = $('#cookieConfigModal');

    function showCookieBanner() {
        if (cookieBanner) {
            // Pequeno atraso para não piscar no carregamento
            setTimeout(() => cookieBanner.classList.add('show'), 600);
        }
    }

    function hideCookieBanner() {
        if (cookieBanner) cookieBanner.classList.remove('show');
    }

    function initCookieBanner() {
        const existing = getConsent();

        if (!existing) {
            showCookieBanner();
        } else {
            // Já consentiu antes — aplica as tags conforme preferência salva
            loadGoogleTags(existing);
        }

        // Aceitar tudo
        const acceptBtn = $('#acceptCookies');
        if (acceptBtn) {
            acceptBtn.addEventListener('click', function () {
                const consent = saveConsent({ analytics: true, ads: true });
                loadGoogleTags(consent);
                hideCookieBanner();
            });
        }

        // Rejeitar tudo (exceto essenciais)
        const rejectBtn = $('#rejectCookies');
        if (rejectBtn) {
            rejectBtn.addEventListener('click', function () {
                const consent = saveConsent({ analytics: false, ads: false });
                loadGoogleTags(consent);
                hideCookieBanner();
            });
        }

        // Abrir configuração granular
        const configBtn = $('#configCookies');
        if (configBtn) {
            configBtn.addEventListener('click', function () {
                openModal(cookieConfigModal);
            });
        }

        // Link "Saiba mais" do banner → abre modal de privacidade
        const policyLink = $('#cookiePolicyLink');
        if (policyLink) {
            policyLink.addEventListener('click', function (e) {
                e.preventDefault();
                openModal($('#privacyModal'));
            });
        }

        // Salvar preferências granulares
        const savePrefsBtn = $('#saveCookiePrefs');
        if (savePrefsBtn) {
            savePrefsBtn.addEventListener('click', function () {
                const analyticsEl = $('#cookieAnalytics');
                const adsEl = $('#cookieAds');
                const consent = saveConsent({
                    analytics: analyticsEl ? analyticsEl.checked : false,
                    ads: adsEl ? adsEl.checked : false
                });
                loadGoogleTags(consent);
                closeModal(cookieConfigModal);
                hideCookieBanner();
            });
        }
    }

    /* ============================================
       5. MODAIS (privacidade e config)
       ============================================ */
    function openModal(modal) {
        if (!modal) return;
        modal.classList.add('show');
        document.body.style.overflow = 'hidden';
    }

    function closeModal(modal) {
        if (!modal) return;
        modal.classList.remove('show');
        // Só libera o scroll se nenhum outro modal estiver aberto
        if (!$('.modal.show')) {
            document.body.style.overflow = '';
        }
    }

    function initModals() {
        const privacyModal = $('#privacyModal');

        // Abrir privacidade pelos links do nav, footer e config
        const privacyTriggers = [
            $('#privacyLinkNav'),
            $('#privacyLinkFooter'),
            $('#cookiesLinkFooter')
        ];

        privacyTriggers.forEach(function (trigger) {
            if (trigger) {
                trigger.addEventListener('click', function (e) {
                    e.preventDefault();
                    // Se for o link de cookies do footer, preferencialmente abre config
                    if (trigger.id === 'cookiesLinkFooter') {
                        openModal(cookieConfigModal);
                    } else {
                        openModal(privacyModal);
                    }
                });
            }
        });

        // Fechar pelo "X"
        const closePrivacy = $('#closePrivacyModal');
        if (closePrivacy) {
            closePrivacy.addEventListener('click', function () {
                closeModal(privacyModal);
            });
        }

        const closeConfig = $('#closeCookieConfig');
        if (closeConfig) {
            closeConfig.addEventListener('click', function () {
                closeModal(cookieConfigModal);
            });
        }

        // Fechar clicando no backdrop (fora do conteúdo)
        $$('.modal').forEach(function (modal) {
            modal.addEventListener('click', function (e) {
                if (e.target === modal) {
                    closeModal(modal);
                }
            });
        });

        // Fechar com ESC
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') {
                $$('.modal.show').forEach(closeModal);
            }
        });
    }

    /* ============================================
       6. MENU MOBILE
       ============================================ */
    function initMobileMenu() {
        const btn = $('#mobileMenuBtn');
        const navList = $('#navList');

        if (!btn || !navList) return;

        btn.addEventListener('click', function () {
            navList.classList.toggle('open');
            const isOpen = navList.classList.contains('open');
            btn.innerHTML = isOpen
                ? '<i class="fas fa-times"></i> Fechar'
                : '<i class="fas fa-bars"></i> Menu';
        });

        // Fecha o menu ao clicar em um link
        navList.querySelectorAll('a').forEach(function (link) {
            link.addEventListener('click', function () {
                navList.classList.remove('open');
                btn.innerHTML = '<i class="fas fa-bars"></i> Menu';
            });
        });
    }

    /* ============================================
       7. SMOOTH SCROLL (fallback p/ navegadores antigos)
       ============================================ */
    function initSmoothScroll() {
        $$('a[href^="#"]').forEach(function (anchor) {
            anchor.addEventListener('click', function (e) {
                const targetId = this.getAttribute('href');
                if (targetId === '#' || targetId.length < 2) return;

                const target = document.querySelector(targetId);
                if (target) {
                    e.preventDefault();
                    const headerOffset = 70;
                    const elementPosition = target.getBoundingClientRect().top;
                    const offsetPosition = elementPosition + window.pageYOffset - headerOffset;

                    window.scrollTo({
                        top: offsetPosition,
                        behavior: 'smooth'
                    });
                }
            });
        });
    }

    /* ============================================
       8. REABRIR PREFERÊNCIAS DE COOKIES
       ============================================ */
    function initCookiePreferences() {
        // O link do footer já é tratado em initModals.
        // Aqui apenas garantimos que as checkboxes reflitam o estado salvo
        // quando o usuário reabrir a configuração.
        const configBtn = $('#configCookies');
        if (configBtn) {
            configBtn.addEventListener('click', function () {
                const saved = getConsent();
                const analyticsEl = $('#cookieAnalytics');
                const adsEl = $('#cookieAds');
                if (saved) {
                    if (analyticsEl) analyticsEl.checked = !!saved.analytics;
                    if (adsEl) adsEl.checked = !!saved.ads;
                }
            });
        }
    }

    /* ============================================
       9. INIT GERAL
       ============================================ */
    document.addEventListener('DOMContentLoaded', function () {
        initCookieBanner();
        initModals();
        initMobileMenu();
        initSmoothScroll();
        initCookiePreferences();
    });

})();
