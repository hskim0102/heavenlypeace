import { HomeView } from '@/components/home/HomeView'
import { getViewer } from '@/lib/session/queries'
import { getHome } from '@/lib/site/queries'

export default async function Page() {
  const [data, viewer] = await Promise.all([getHome(), getViewer()])
  return <HomeView data={data} role={viewer.role} />
}
