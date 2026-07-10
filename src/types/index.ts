export interface Profile {
  id: string
  username: string
  is_admin?: boolean
  created_at: string
}

export interface Spot {
  id: string
  name: string
  description: string
  latitude: number
  longitude: number
  created_by: string
  rating_avg: number
  created_at: string
  photo_url?: string
}

export interface Review {
  id: string
  spot_id: string
  user_id: string
  rating: number
  comment: string
  created_at: string
  profiles?: { username: string }
}
