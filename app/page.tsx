import { HomeView } from '@/components/home/HomeView'
import { getHome } from '@/lib/site/queries'

export default async function Page() {
  return <HomeView data={await getHome()} />
}
