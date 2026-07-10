import { useEffect, useState, useCallback } from 'react'
import { MapContainer as LeafletMap, TileLayer, Marker, Popup, Polygon, useMapEvents } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import { supabase } from '../lib/supabaseClient'
import type { Spot, Review } from '../types'
import { Star, Search, X, MapPin } from 'lucide-react'
import SuggestPoint from './SuggestPoint'

const shawarmaIcon = L.divIcon({
  className: '',
  html: `<div style="
    width: 36px; height: 36px; display: flex; align-items: center; justify-content: center;
    background: linear-gradient(135deg, #f59e0b, #d97706); border-radius: 50% 50% 50% 0;
    transform: rotate(-45deg); box-shadow: 0 2px 8px rgba(0,0,0,0.3);
    border: 2px solid white;
  "><span style="transform: rotate(45deg); font-size: 18px; line-height: 1;">🥙</span></div>
  <div style="position: absolute; bottom: -6px; left: 50%; margin-left: -6px;
    width: 12px; height: 6px; background: rgba(0,0,0,0.2); border-radius: 50%;"></div>`,
  iconSize: [36, 42],
  iconAnchor: [18, 42],
  popupAnchor: [0, -42],
})

const MASK_COLOR = '#eaebec'
const BORDER_COLOR = '#4a5568'

const WORLD_OUTER: [number, number][] = [
  [-89.9, -179.9],
  [89.9, -179.9],
  [89.9, 179.9],
  [-89.9, 179.9],
  [-89.9, -179.9],
]

interface Props {
  user: any
}

function AddReviewForm({ spotId, onClose }: { spotId: string; onClose: () => void }) {
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { error: insertError } = await supabase.from('reviews').insert({
      spot_id: spotId,
      user_id: user.id,
      rating,
      comment,
    })

    if (insertError) {
      if (insertError.message?.includes('unique') || insertError.code === '23505') {
        setError('Вы уже оставляли отзыв на эту точку')
      } else {
        setError(insertError.message)
      }
      return
    }

    onClose()
  }

  return (
    <div className="mt-3 border-t pt-3">
      <h4 className="font-semibold mb-2">Оставить отзыв</h4>
      {error && <p className="text-red-500 text-sm mb-2">{error}</p>}
      <form onSubmit={handleSubmit} className="space-y-2">
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => setRating(star)}
              className="text-amber-400"
            >
              <Star size={20} fill={star <= rating ? 'currentColor' : 'none'} />
            </button>
          ))}
        </div>
        <textarea
          placeholder="Комментарий"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 resize-none"
          rows={2}
        />
        <div className="flex gap-2">
          <button
            type="submit"
            className="bg-amber-500 hover:bg-amber-600 text-white px-4 py-2 rounded-lg text-sm font-medium"
          >
            Отправить
          </button>
          <button
            type="button"
            onClick={onClose}
            className="bg-gray-200 hover:bg-gray-300 px-4 py-2 rounded-lg text-sm"
          >
            Отмена
          </button>
        </div>
      </form>
    </div>
  )
}

function SpotMarker({ spot, user }: { spot: Spot; user: any }) {
  const [reviews, setReviews] = useState<Review[]>([])
  const [showReviewForm, setShowReviewForm] = useState(false)
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    supabase
      .from('reviews')
      .select('*, profiles(username)')
      .eq('spot_id', spot.id)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        if (data) setReviews(data)
      })
  }, [spot.id, refresh])

  const avgRating = reviews.length
    ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
    : '—'

  const userReviewed = user && reviews.some((r) => r.user_id === user.id)

  return (
    <Marker position={[spot.latitude, spot.longitude]} icon={shawarmaIcon}>
      <Popup maxWidth={320} minWidth={250}>
        <div className="min-w-[200px]">
          <h3 className="font-bold text-lg">{spot.name}</h3>
          {spot.photo_url && (
            <img
              src={spot.photo_url}
              alt={spot.name}
              className="w-full h-36 object-cover rounded-lg mb-2"
            />
          )}
          <p className="text-gray-600 text-sm mb-1">{spot.description}</p>
          <div className="flex items-center gap-1 text-sm mb-2">
            <Star size={16} className="text-amber-400" fill="currentColor" />
            <span className="font-semibold">{avgRating}</span>
            <span className="text-gray-400">({reviews.length} отзывов)</span>
          </div>

          {reviews.length > 0 && (
            <div className="max-h-40 overflow-y-auto space-y-2 mb-3">
              {reviews.map((r) => (
                <div key={r.id} className="text-sm bg-gray-50 rounded-lg p-2">
                  <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
                    <span className="font-medium">{r.profiles?.username || 'Аноним'}</span>
                    <span>{new Date(r.created_at).toLocaleDateString('ru-RU')}</span>
                  </div>
                  <div className="flex items-center gap-1 text-amber-400">
                    {Array.from({ length: r.rating }, (_, i) => (
                      <Star key={i} size={12} fill="currentColor" />
                    ))}
                  </div>
                  <p className="text-gray-700 mt-0.5">{r.comment}</p>
                </div>
              ))}
            </div>
          )}

          {user && !userReviewed && !showReviewForm && (
            <button
              onClick={() => setShowReviewForm(true)}
              className="text-amber-600 text-sm font-medium hover:underline"
            >
              Написать отзыв
            </button>
          )}

          {userReviewed && (
            <p className="text-gray-400 text-xs">Вы уже оставили отзыв</p>
          )}

          {showReviewForm && (
            <AddReviewForm
              spotId={spot.id}
              onClose={() => {
                setShowReviewForm(false)
                setRefresh((r) => r + 1)
              }}
            />
          )}
        </div>
      </Popup>
    </Marker>
  )
}

async function fetchRussiaMaskCoords(): Promise<[number, number][][]> {
  const resp = await fetch(
    'https://raw.githubusercontent.com/datasets/geo-countries/master/data/countries.geojson'
  )
  if (!resp.ok) throw new Error('Failed to fetch country boundaries')
  const data = await resp.json()

  const russia = data.features.find(
    (f: any) =>
      f.properties?.ADMIN === 'Russia' ||
      f.properties?.ISO_A3 === 'RUS'
  )
  if (!russia) throw new Error('Russia not found in GeoJSON')

  const geom = russia.geometry
  const rings: [number, number][][] = []

  if (geom.type === 'Polygon') {
    rings.push(geom.coordinates[0] as [number, number][])
    for (let i = 1; i < geom.coordinates.length; i++) {
      rings.push(geom.coordinates[i] as [number, number][])
    }
  } else if (geom.type === 'MultiPolygon') {
    for (const poly of geom.coordinates) {
      rings.push(poly[0] as [number, number][])
      for (let i = 1; i < poly.length; i++) {
        rings.push(poly[i] as [number, number][])
      }
    }
  }

  return rings
}

function RussiaMask() {
  const [maskPos, setMaskPos] = useState<[number, number][][] | null>(null)
  const [rings, setRings] = useState<[number, number][][]>([])

  useEffect(() => {
    fetchRussiaMaskCoords()
      .then((r) => {
        const reversed = r.map((ring) => [...ring].reverse())
        setMaskPos([WORLD_OUTER, ...reversed])
        setRings(r)
      })
      .catch((err) => console.warn('Mask not loaded:', err))
  }, [])

  return (
    <>
      {maskPos && (
        <Polygon
          positions={maskPos}
          pathOptions={{
            color: MASK_COLOR,
            fillColor: MASK_COLOR,
            fillOpacity: 1,
            weight: 0,
          }}
        />
      )}
      {rings.map((ring, i) => (
        <Polygon
          key={i}
          positions={ring}
          pathOptions={{
            color: BORDER_COLOR,
            fillColor: BORDER_COLOR,
            fillOpacity: 0,
            weight: 1.5,
            opacity: 0.6,
          }}
        />
      ))}
    </>
  )
}

export default function MapView({ user }: Props) {
  const [spots, setSpots] = useState<Spot[]>([])
  const [clickPos, setClickPos] = useState<[number, number] | null>(null)
  const [refreshSpots, setRefreshSpots] = useState(0)
  const [showSuggestForm, setShowSuggestForm] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    supabase
      .from('spots')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        if (data) setSpots(data)
      })
  }, [refreshSpots])

  const handleMapClick = useCallback(
    (pos: [number, number]) => {
      if (user) {
        setClickPos(pos)
        setShowSuggestForm(true)
      }
    },
    [user]
  )

  const displaySpots = searchQuery.trim()
    ? spots.filter((s) => s.name.toLowerCase().includes(searchQuery.toLowerCase()))
    : spots

  return (
    <>
      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[1000] w-full max-w-md px-4">
        <div className="relative">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Поиск шаурмы по названию..."
            className="w-full pl-10 pr-10 py-3 bg-white/95 backdrop-blur-sm border border-gray-200 rounded-2xl shadow-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      <LeafletMap
        center={[62, 95]}
        zoom={4}
        className="w-full h-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://2gis.ru">2ГИС</a>'
          url="https://tile2.maps.2gis.com/tiles?x={x}&y={y}&z={z}"
        />
        <RussiaMask />
        <ClickHandler onClick={handleMapClick} />
        {displaySpots.map((spot) => (
          <SpotMarker key={spot.id} spot={spot} user={user} />
        ))}
      </LeafletMap>

      {!searchQuery && spots.length > 0 && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-[1000] bg-white/90 backdrop-blur-sm px-5 py-2.5 rounded-2xl shadow-xl text-sm text-gray-600 flex items-center gap-2">
          <MapPin size={16} className="text-amber-500" />
          {spots.length} точек на карте · Нажми на карту, чтобы предложить новую
        </div>
      )}

      {showSuggestForm && clickPos && (
        <SuggestPoint
          position={clickPos}
          onClose={() => {
            setShowSuggestForm(false)
            setClickPos(null)
            setRefreshSpots((r) => r + 1)
          }}
        />
      )}
    </>
  )
}

function ClickHandler({ onClick }: { onClick: (pos: [number, number]) => void }) {
  useMapEvents({
    click(e) {
      onClick([e.latlng.lat, e.latlng.lng])
    },
  })
  return null
}
