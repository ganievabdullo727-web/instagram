import { getUsers } from '@/features/admin/admin.server'
import UsersList from '@/features/admin/UsersList'

export default async function AdminUsersPage() {
  return <UsersList initialPage={await getUsers()} />
}
