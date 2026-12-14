'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { AnimatePresence } from 'framer-motion';
import { LuArrowLeft } from 'react-icons/lu';
import MenuDisplay from '@/components/MenuDisplay';
import RecentOrders from '@/components/RecentOrders';
import StorefrontView from '@/components/StorefrontView';
import { useSeason } from '@/components/Season';
import { MenuProvider } from '@/contexts/MenuContext';
import { CartProvider } from '@/contexts/CartContext';

function HomeContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const isNatal = useSeason() === 'natal';
  const tabParam = searchParams?.get('tab') ?? null;
  const [activeTab, setActiveTab] = useState<'menu' | 'orders'>(
    tabParam === 'orders' ? 'orders' : 'menu'
  );
  const [hasNotification, setHasNotification] = useState(false);

  useEffect(() => {
    setActiveTab(tabParam === 'orders' ? 'orders' : 'menu');
  }, [tabParam]);

  useEffect(() => {
    const checkNotifications = () => {
      try {
        const notifyOrders = JSON.parse(localStorage.getItem('notifyOrders') || '[]');
        setHasNotification(Array.isArray(notifyOrders) && notifyOrders.length > 0);
      } catch {
        setHasNotification(false);
      }
    };
    checkNotifications();
    const interval = setInterval(checkNotifications, 5000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent('docheff-tab-state', { detail: { tab: activeTab, hasNotification } })
    );
  }, [activeTab, hasNotification]);

  const goMenu = () => {
    setActiveTab('menu');
    router.replace('/', { scroll: false });
  };

  const goOrders = () => {
    setActiveTab('orders');
    setHasNotification(false);
    router.replace('/?tab=orders', { scroll: false });
  };

  useEffect(() => {
    const onMenu = () => goMenu();
    const onOrders = () => goOrders();
    window.addEventListener('docheff-tab-menu', onMenu);
    window.addEventListener('docheff-tab-orders', onOrders);
    return () => {
      window.removeEventListener('docheff-tab-menu', onMenu);
      window.removeEventListener('docheff-tab-orders', onOrders);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="min-h-screen">
      <AnimatePresence initial={false} mode="wait">
        {activeTab === 'menu' ? (
          <MenuDisplay key="menu" showHero />
        ) : (
          <StorefrontView key="orders" className="storefront-orders-shell">
            <section className="storefront-orders-banner" aria-labelledby="client-orders-title">
              <div className="relative z-10 min-w-0">
                <span className="storefront-eyebrow">
                  {isNatal ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src="/natal/azevinho.svg"
                      alt=""
                      aria-hidden="true"
                      className="christmas-eyebrow-holly"
                    />
                  ) : (
                    <span />
                  )}
                  {isNatal ? "ACOMPANHAMENTO · NATAL NO DO'CHEFF" : 'ACOMPANHAMENTO EM TEMPO REAL'}
                </span>
                <h1 id="client-orders-title">
                  Seus <em>pedidos.</em>
                </h1>
                <p>
                  Acompanhe cada etapa do preparo até a entrega, consulte o histórico pelo seu telefone e envie comprovantes PIX com facilidade.
                </p>
              </div>

              <button
                type="button"
                onClick={goMenu}
                className="storefront-orders-back relative z-10 shrink-0"
              >
                <LuArrowLeft className="h-4 w-4" aria-hidden="true" />
                Voltar ao cardápio
              </button>
            </section>

            <RecentOrders onGoMenu={goMenu} />
          </StorefrontView>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function Home() {
  return (
    <CartProvider>
      <MenuProvider>
        <Suspense fallback={<div className="min-h-[50vh]" />}>
          <HomeContent />
        </Suspense>
      </MenuProvider>
    </CartProvider>
  );
}
