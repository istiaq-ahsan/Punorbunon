import AccountLayout from '../components/layout/AccountLayout.jsx';
import AdminLayout from '../components/layout/AdminLayout.jsx';
import PublicLayout from '../components/layout/PublicLayout.jsx';
import WorkspaceLayout from '../components/layout/WorkspaceLayout.jsx';

export default function RouteLayout({ layout, children }) {
  if (layout === 'account') return <AccountLayout>{children}</AccountLayout>;
  if (layout === 'workspace') return <WorkspaceLayout>{children}</WorkspaceLayout>;
  if (layout === 'admin') return <AdminLayout>{children}</AdminLayout>;
  return <PublicLayout>{children}</PublicLayout>;
}
