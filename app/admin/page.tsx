import type {Metadata} from 'next';
import {AdminDashboard} from '@/components/admin/dashboard';

export const metadata:Metadata={title:'Admin · Archie & Anie',robots:{index:false,follow:false}};
/** The page itself holds no data: everything loads from /api/admin/*, which answers 404 to anyone
 *  not on the admin allowlist. */
export default function AdminPage(){return <AdminDashboard/>;}
