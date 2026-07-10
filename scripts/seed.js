import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const envPath = resolve(__dirname, '..', '.env.local')
const envRaw = readFileSync(envPath, 'utf-8')

const url = envRaw.match(/VITE_SUPABASE_URL=(.+)/)?.[1]?.trim()
const key = envRaw.match(/VITE_SUPABASE_ANON_KEY=(.+)/)?.[1]?.trim()

if (!url || !key) {
  console.error('❌ Не найден VITE_SUPABASE_URL или VITE_SUPABASE_ANON_KEY в .env.local')
  process.exit(1)
}

const supabase = createClient(url, key)

const spots = [
  // === КУРГАН ===
  { name: 'Шаурма на Гоголя', lat: 55.4397, lng: 65.3468 },
  { name: 'Шаурма Дом Восточной Кухни', lat: 55.4325, lng: 65.3402 },
  { name: 'Шаурма на К.Мяготина', lat: 55.4481, lng: 65.3245 },
  { name: 'Шаурма Street Food', lat: 55.4405, lng: 65.3520 },
  { name: 'Шаурма на Троицкой', lat: 55.4452, lng: 65.3428 },
  { name: 'KFC (Шаурма)', lat: 55.4348, lng: 65.3385 },
  { name: 'Шаурма на Ленина', lat: 55.4410, lng: 65.3550 },
  { name: 'Шаурма у Вокзала', lat: 55.4278, lng: 65.3258 },
  { name: 'Шаурма на Пролетарской', lat: 55.4380, lng: 65.3300 },
  { name: 'ШаурМастер', lat: 55.4435, lng: 65.3480 },
  { name: 'Шаурма на Красина', lat: 55.4470, lng: 65.3350 },
  { name: 'Донер на Савельева', lat: 55.4355, lng: 65.3450 },
  { name: 'Шаурма на Куйбышева', lat: 55.4425, lng: 65.3600 },
  { name: 'Шаурмичная №1', lat: 55.4460, lng: 65.3380 },
  { name: 'Восточный Двор', lat: 55.4390, lng: 65.3650 },
  { name: 'Шаурма на Сибирской', lat: 55.4495, lng: 65.3320 },
  { name: 'Донер Кебаб', lat: 55.4365, lng: 65.3555 },
  { name: 'Шаурма бум', lat: 55.4440, lng: 65.3250 },
  { name: 'Шаурма на Пушкина', lat: 55.4400, lng: 65.3420 },
  { name: 'Узбечка', lat: 55.4485, lng: 65.3500 },
  { name: 'Шаурма на Дзержинского', lat: 55.4375, lng: 65.3490 },
  { name: 'Лаваш с Курицей', lat: 55.4455, lng: 65.3560 },
  { name: 'Шаурма на Бурова-Петрова', lat: 55.4430, lng: 65.3700 },
  { name: 'Заправься Шаурмой', lat: 55.4350, lng: 65.3620 },
  { name: 'АЗС Шаурма', lat: 55.4500, lng: 65.3450 },

  // МОСКВА (несколько популярных)
  { name: 'Шаурма Master', lat: 55.7612, lng: 37.6270 },
  { name: 'Шаурмичная №1 на Тверской', lat: 55.7650, lng: 37.6150 },
  { name: 'Лаваш-Кебаб', lat: 55.7550, lng: 37.6500 },
  { name: 'Донер Кинг', lat: 55.7580, lng: 37.6000 },
  { name: 'Шаурма на Пятницкой', lat: 55.7450, lng: 37.6300 },

  // САНКТ-ПЕТЕРБУРГ
  { name: 'Шаверма на Невском', lat: 59.9310, lng: 30.3250 },
  { name: 'Шаверма у Гостинки', lat: 59.9340, lng: 30.3320 },
  { name: 'Piter Shawarma', lat: 59.9400, lng: 30.3150 },

  // ЕКАТЕРИНБУРГ
  { name: 'Шаурма на Вайнера', lat: 56.8380, lng: 60.6050 },
  { name: 'Уральская Шаурма', lat: 56.8350, lng: 60.6150 },
  { name: 'Донер на Ленина', lat: 56.8420, lng: 60.6200 },

  // НОВОСИБИРСК
  { name: 'Шаурма на Красном', lat: 55.0300, lng: 82.9200 },
  { name: 'Сибирская Шаурма', lat: 55.0350, lng: 82.9100 },

  // КАЗАНЬ
  { name: 'Татарская Шаурма', lat: 55.7950, lng: 49.1250 },
  { name: 'Шаурма на Баумана', lat: 55.7880, lng: 49.1180 },

  // ЧЕЛЯБИНСК
  { name: 'Шаурма на Кировке', lat: 55.1650, lng: 61.4030 },
  { name: 'Южноуральская Шаурма', lat: 55.1700, lng: 61.3950 },

  // ТЮМЕНЬ
  { name: 'Шаурма на Республики', lat: 57.1570, lng: 65.5350 },
  { name: 'Сибирский Донер', lat: 57.1500, lng: 65.5450 },

  // ОМСК
  { name: 'Шаурма на Любинском', lat: 54.9900, lng: 73.3700 },
  { name: 'Омская Шаурма', lat: 54.9830, lng: 73.3650 },
]

async function seed() {
  console.log('🔌 Подключаюсь к Supabase...')

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    console.log('⚠️  Пользователь не найден. Вставлю without created_by.')
  }

  let count = 0
  for (const spot of spots) {
    const { error } = await supabase.from('spots').insert({
      name: spot.name,
      description: 'Шаурма',
      latitude: spot.lat,
      longitude: spot.lng,
      created_by: user?.id || null,
    })
    if (!error) count++
  }

  console.log(`✅ Добавлено ${count} из ${spots.length} точек шаурмы!`)
}

seed().catch((err) => console.error('❌ Ошибка:', err))
