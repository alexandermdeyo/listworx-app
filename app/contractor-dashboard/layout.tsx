import RouteFirstVisit from './RouteFirstVisit';

export default function ContractorDashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <RouteFirstVisit />
    </>
  );
}
