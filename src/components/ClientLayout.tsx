'use client';

import Header from './Header';
import ChatbotWidget from './ChatbotWidget';
import BarraSuperiorMovil from './movil/BarraSuperiorMovil';
import ServiceWorkerRegister from './ServiceWorkerRegister';
import DescargasNativas from './DescargasNativas';
import AvisoSinConexion from './AvisoSinConexion';
import PrecargaSinConexion from './PrecargaSinConexion';

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <BarraSuperiorMovil />
      <div className="app-content">{children}</div>
      <ChatbotWidget />
      <ServiceWorkerRegister />
      <DescargasNativas />
      <AvisoSinConexion className="fixed bottom-4 left-1/2 z-[1200] hidden -translate-x-1/2 rounded-full shadow-lg md:block" />
      <PrecargaSinConexion />
    </>
  );
}
