import { useEffect, useState } from 'react'
import { supabase } from './lib/supabaseClient'
import MapView from './components/MapContainer'
import Auth from './components/Auth'
import AdminPanel from './components/AdminPanel'
import { MapPin, LogOut, User, Shield } from 'lucide-react'

export default function App() {
  const [user, setUser] = useState<any>(null)
  const [showAuth, setShowAuth] = useState(false)
  const [profile, setProfile] = useState<any>(null)
  const [showAdmin, setShowAdmin] = useState(false)

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) initProfile(user)
      else setUser(null)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      setUser(session?.user ?? null)
      if (session?.user) initProfile(session.user)
      else setProfile(null)
    })

    return () => subscription.unsubscribe()
  }, [])

  const initProfile = async (authUser: any) => {
    setUser(authUser)
    const { data: existing } = await supabase
      .from('profiles')
      .select('username, is_admin')
      .eq('id', authUser.id)
      .single()

    if (existing) {
      setProfile(existing)
    } else {
      const username = authUser.user_metadata?.username || 'Пользователь'
      await supabase.from('profiles').insert({ id: authUser.id, username })
      setProfile({ username, is_admin: false })
    }
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    setUser(null)
    setProfile(null)
  }

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden">
      <header className="bg-white shadow-md z-[1000] px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MapPin size={28} className="text-amber-500" />
          <h1 className="text-2xl font-bold text-gray-800">Моя Шаурма</h1>
        </div>

        <div className="flex items-center gap-2">
          {user ? (
            <>
              {profile?.is_admin && (
                <button
                  onClick={() => setShowAdmin(true)}
                  className="flex items-center gap-1 bg-purple-50 hover:bg-purple-100 text-purple-700 px-4 py-2 rounded-xl text-sm font-medium transition-colors"
                >
                  <Shield size={16} /> Модерация
                </button>
              )}
              <div className="flex items-center gap-2 text-gray-600">
                <User size={18} />
                <span className="font-medium">{profile?.username || 'Пользователь'}</span>
              </div>
              <button
                onClick={handleLogout}
                className="flex items-center gap-1 bg-gray-100 hover:bg-gray-200 px-4 py-2 rounded-xl text-sm font-medium transition-colors"
              >
                <LogOut size={16} /> Выйти
              </button>
            </>
          ) : (
            <button
              onClick={() => setShowAuth(true)}
              className="bg-amber-500 hover:bg-amber-600 text-white px-6 py-2 rounded-xl text-sm font-medium transition-colors"
            >
              Войти
            </button>
          )}
        </div>
      </header>

      <main className="flex-1 relative">
        <MapView user={user} />
      </main>

      {showAuth && <Auth onClose={() => setShowAuth(false)} />}
      {showAdmin && <AdminPanel onClose={() => setShowAdmin(false)} />}
    </div>
  )
}
