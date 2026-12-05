import Layout from './components/Layout'
import { useProfile } from './lib/profile'
import { useRoute } from './lib/router'
import Home from './pages/Home'
import Live from './pages/Live'
import Session from './pages/Session'
import Setup from './pages/Setup'

export default function App() {
  const route = useRoute()
  const [profile, saveProfile] = useProfile()

  if (route.name === 'live') return <Live talkId={route.id} profile={profile} onSaveProfile={saveProfile} />

  return (
    <Layout hasProfile={profile !== null}>
      {route.name === 'home' && <Home hasProfile={profile !== null} />}
      {route.name === 'session' && <Session id={route.id} />}
      {route.name === 'setup' && <Setup profile={profile} onSave={saveProfile} />}
    </Layout>
  )
}
