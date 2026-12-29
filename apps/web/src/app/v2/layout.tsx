import type { Metadata } from 'next';
import V2Header from '@/components/v2/V2Header';
import V2MobileBottomNav from '@/components/v2/V2MobileBottomNav';
import './v2.css';

export const metadata: Metadata = {
  title: 'Baby Tracker v2 | Claymorphism Dashboard',
  description:
    'Track baby feeding, diaper, sleep, growth, and vaccine schedules in Baby Tracker v2.',
};

export default function V2Layout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="v2-theme min-h-screen bg-[#FDF2F8] text-[#0F172A] pb-28 md:pb-12">
      <V2Header />
      {children}
      <V2MobileBottomNav />
    </div>
  );
}
