import type { Metadata } from 'next';
import { AdminHomepageSectionsClient } from './AdminHomepageSectionsClient';

export const metadata: Metadata = {
  title: 'Homepage Sections | FlipStore Admin',
  description: 'Manage homepage merchandising sections.',
};

export default function AdminHomepageSectionsPage() {
  return <AdminHomepageSectionsClient />;
}
