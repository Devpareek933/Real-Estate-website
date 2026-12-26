import * as dotenv from 'dotenv';
import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  amenities,
  inquiries,
  properties,
  propertyAmenities,
  propertyMedia,
  users,
} from './schema.ts';

dotenv.config();

const MEDIA = {
  heroVilla: '/src/assets/images/hero_modern_villa_1798269689476.jpg',
  skylineApt: '/src/assets/images/prop_skyline_apartment_1798269690078.jpg',
  courtyardVilla: '/src/assets/images/prop_courtyard_villa_1798269690596.jpg',
  commercialOffice: '/src/assets/images/prop_commercial_office_1798269690793.jpg',
  residentialPlot: '/src/assets/images/prop_residential_plot_1798269691406.jpg',
  penthouseTerrace: '/src/assets/images/prop_penthouse_terrace_1798269690908.jpg',
};

const AMENITY_SEED = [
  { name: '24/7 Security & CCTV', slug: '24-7-security', category: 'security' },
  { name: 'Covered Parking', slug: 'covered-parking', category: 'utility' },
  { name: 'Power Backup', slug: 'power-backup', category: 'utility' },
  { name: 'Swimming Pool', slug: 'swimming-pool', category: 'leisure' },
  { name: 'Clubhouse', slug: 'clubhouse', category: 'leisure' },
  { name: 'Fitness Studio', slug: 'fitness-studio', category: 'wellness' },
  { name: 'Landscaped Gardens', slug: 'landscaped-gardens', category: 'outdoor' },
  { name: 'Private Terrace', slug: 'private-terrace', category: 'outdoor' },
  { name: 'High-Speed Elevators', slug: 'high-speed-elevators', category: 'utility' },
  { name: 'EV Charging Bay', slug: 'ev-charging', category: 'utility' },
  { name: 'Rainwater Harvesting', slug: 'rainwater-harvesting', category: 'sustainability' },
  { name: 'Vaastu Compliant', slug: 'vaastu-compliant', category: 'design' },
  { name: 'Concierge Desk', slug: 'concierge-desk', category: 'service' },
  { name: 'Fiber Ready', slug: 'fiber-ready', category: 'connectivity' },
];

const AGENT_SEED = [
  {
    name: 'Ananya Deshmukh',
    email: 'ananya.deshmukh@propnest.example',
    phone: '+91 98201 44512',
    role: 'agent',
    reraId: 'MAHARERA A51900038214',
    avatarUrl: null,
  },
  {
    name: 'Rohan Kulkarni',
    email: 'rohan.kulkarni@propnest.example',
    phone: '+91 98804 71209',
    role: 'agent',
    reraId: 'PRM/KA/RERA/1251/446',
    avatarUrl: null,
  },
  {
    name: 'Meera Nair',
    email: 'meera.nair@propnest.example',
    phone: '+91 98112 63084',
    role: 'agent',
    reraId: 'HRERA-PKL-GGM-2198',
    avatarUrl: null,
  },
];

interface SeedProperty {
  slug: string;
  title: string;
  description: string;
  listingType: 'sale' | 'rent';
  propertyType: 'apartment' | 'villa' | 'plot' | 'commercial';
  status: 'available' | 'sold' | 'rented' | 'draft';
  price: number;
  areaSqFt: number;
  bedrooms: number;
  bathrooms: number;
  city: string;
  state: string;
  address: string;
  postalCode: string;
  latitude: number;
  longitude: number;
  isFeatured: boolean;
  agentEmail: string;
  media: string[];
  amenities: string[];
}

const PROPERTY_SEED: SeedProperty[] = [
  {
    slug: 'seafront-skyline-4bhk-worli-mumbai',
    title: 'Seafront 4 BHK Residence at Worli Promenade',
    description:
      'High-floor corner residence overlooking the Arabian Sea and Bandra-Worli Sea Link. Finished in honed travertine flooring, Burmese walnut millwork, and acoustic floor-to-ceiling glazing. Includes private lift lobby, staff quarters, and three tandem EV-ready parking bays.',
    listingType: 'sale',
    propertyType: 'apartment',
    status: 'available',
    price: 128000000, // ₹12.8 Cr
    areaSqFt: 3280,
    bedrooms: 4,
    bathrooms: 5,
    city: 'Mumbai',
    state: 'Maharashtra',
    address: 'Tower B, Dr. Annie Besant Road, Worli',
    postalCode: '400018',
    latitude: 19.0176,
    longitude: 72.8162,
    isFeatured: true,
    agentEmail: 'ananya.deshmukh@propnest.example',
    media: [MEDIA.skylineApt, MEDIA.penthouseTerrace, MEDIA.courtyardVilla],
    amenities: ['24-7-security', 'covered-parking', 'power-backup', 'swimming-pool', 'fitness-studio', 'high-speed-elevators', 'ev-charging', 'concierge-desk'],
  },
  {
    slug: 'courtyard-limestone-villa-whitefield-bengaluru',
    title: 'Cantilevered Courtyard Villa in Whitefield',
    description:
      'Architect-designed 4 BHK limestone and teak residence wrapped around a serene reflecting courtyard and lap pool. Set within a low-density gated enclave of 24 villas featuring double-height living volume, modular Miele kitchen, solar water heating, and private garden lawn.',
    listingType: 'sale',
    propertyType: 'villa',
    status: 'available',
    price: 64500000, // ₹6.45 Cr
    areaSqFt: 4850,
    bedrooms: 4,
    bathrooms: 5,
    city: 'Bengaluru',
    state: 'Karnataka',
    address: 'Villa 14, Palm Meadows Enclave, Whitefield',
    postalCode: '560066',
    latitude: 12.9698,
    longitude: 77.7499,
    isFeatured: true,
    agentEmail: 'rohan.kulkarni@propnest.example',
    media: [MEDIA.heroVilla, MEDIA.courtyardVilla, MEDIA.penthouseTerrace],
    amenities: ['24-7-security', 'covered-parking', 'power-backup', 'swimming-pool', 'clubhouse', 'landscaped-gardens', 'ev-charging', 'rainwater-harvesting', 'vaastu-compliant'],
  },
  {
    slug: 'grade-a-glass-office-bkc-mumbai',
    title: 'Grade-A Full-Floor Office Suite at BKC',
    description:
      'Plug-and-play corporate headquarters floor with double-height curtain glazing, terrazzo reception lounge, 110 ergonomic workstations, three boardrooms, and dedicated executive cafeteria. LEED Gold certified commercial tower within five minutes of the metro station.',
    listingType: 'rent',
    propertyType: 'commercial',
    status: 'available',
    price: 1850000, // ₹18.5 Lakh / mo
    areaSqFt: 7400,
    bedrooms: 0,
    bathrooms: 4,
    city: 'Mumbai',
    state: 'Maharashtra',
    address: 'C-62, G Block, Bandra Kurla Complex',
    postalCode: '400051',
    latitude: 19.0653,
    longitude: 72.8687,
    isFeatured: true,
    agentEmail: 'ananya.deshmukh@propnest.example',
    media: [MEDIA.commercialOffice, MEDIA.skylineApt],
    amenities: ['24-7-security', 'covered-parking', 'power-backup', 'high-speed-elevators', 'ev-charging', 'concierge-desk', 'fiber-ready'],
  },
  {
    slug: 'sky-terrace-penthouse-indiranagar-bengaluru',
    title: 'Duplex Penthouse with Private Timber Deck',
    description:
      'Unobstructed canopy views from a sprawling 1,400 sq. ft. landscaped terrace fitted with a teak pergola and recessed ambient lighting. Three expansive suites, a study overlooking the courtyard, Italian stone kitchen island, and seamless indoor-outdoor sliding glass walls.',
    listingType: 'sale',
    propertyType: 'apartment',
    status: 'available',
    price: 48000000, // ₹4.8 Cr
    areaSqFt: 3650,
    bedrooms: 3,
    bathrooms: 4,
    city: 'Bengaluru',
    state: 'Karnataka',
    address: '100 Feet Road, Indiranagar',
    postalCode: '560038',
    latitude: 12.9784,
    longitude: 77.6408,
    isFeatured: true,
    agentEmail: 'rohan.kulkarni@propnest.example',
    media: [MEDIA.penthouseTerrace, MEDIA.skylineApt, MEDIA.heroVilla],
    amenities: ['24-7-security', 'covered-parking', 'power-backup', 'private-terrace', 'fitness-studio', 'high-speed-elevators', 'vaastu-compliant', 'fiber-ready'],
  },
  {
    slug: 'hillview-corner-estate-plot-nandi-hills-bengaluru',
    title: 'East-Facing Corner Estate Plot near Nandi Hills',
    description:
      'Clear-title, RERA-approved 5,400 sq. ft. corner residential plot inside an established gated community with underground cabling, avenue plantations, blacktop internal roads, and an operational clubhouse. Ready for immediate villa construction.',
    listingType: 'sale',
    propertyType: 'plot',
    status: 'available',
    price: 19500000, // ₹1.95 Cr
    areaSqFt: 5400,
    bedrooms: 0,
    bathrooms: 0,
    city: 'Bengaluru',
    state: 'Karnataka',
    address: 'Plot 28, Ridgewood Estates, Devanahalli',
    postalCode: '562110',
    latitude: 13.2498,
    longitude: 77.7116,
    isFeatured: true,
    agentEmail: 'rohan.kulkarni@propnest.example',
    media: [MEDIA.residentialPlot, MEDIA.heroVilla],
    amenities: ['24-7-security', 'clubhouse', 'landscaped-gardens', 'rainwater-harvesting', 'vaastu-compliant'],
  },
  {
    slug: 'twilight-lap-pool-villa-assagao-goa',
    title: '5 BHK Laterite & Slate Pool Villa in Assagao',
    description:
      'Restful tropical sanctuary crafted in natural slate stone and seasoned teak. Features a 15-metre emerald-tiled lap pool, shaded travertine deck, double-height dining pavilion, five en-suite bedrooms, and mature coconut palms just 12 minutes from Vagator Beach.',
    listingType: 'sale',
    propertyType: 'villa',
    status: 'available',
    price: 89000000, // ₹8.9 Cr
    areaSqFt: 5200,
    bedrooms: 5,
    bathrooms: 6,
    city: 'Goa',
    state: 'Goa',
    address: 'House 412, Badem Road, Assagao, North Goa',
    postalCode: '403507',
    latitude: 15.5916,
    longitude: 73.7675,
    isFeatured: true,
    agentEmail: 'ananya.deshmukh@propnest.example',
    media: [MEDIA.courtyardVilla, MEDIA.heroVilla, MEDIA.penthouseTerrace],
    amenities: ['24-7-security', 'covered-parking', 'power-backup', 'swimming-pool', 'landscaped-gardens', 'private-terrace', 'rainwater-harvesting'],
  },
  {
    slug: 'golf-course-road-3bhk-rent-gurugram',
    title: 'Furnished 3 BHK Suite on Golf Course Road',
    description:
      'Expansive corporate-ready apartment with views of the Aravalli ridge and landscaped greens. Designed for natural cross-ventilation with wide balconies, European appliances, VRV climate control, and direct access to residents lounge and tennis courts.',
    listingType: 'rent',
    propertyType: 'apartment',
    status: 'available',
    price: 245000, // ₹2.45 Lakh / mo
    areaSqFt: 2480,
    bedrooms: 3,
    bathrooms: 3,
    city: 'Gurugram',
    state: 'Haryana',
    address: 'Sector 42, Golf Course Road',
    postalCode: '122009',
    latitude: 28.4595,
    longitude: 77.0964,
    isFeatured: false,
    agentEmail: 'meera.nair@propnest.example',
    media: [MEDIA.skylineApt, MEDIA.commercialOffice],
    amenities: ['24-7-security', 'covered-parking', 'power-backup', 'swimming-pool', 'clubhouse', 'fitness-studio', 'high-speed-elevators', 'fiber-ready'],
  },
  {
    slug: 'studio-office-cyber-city-gurugram',
    title: 'Boutique Tech Office Floor in Cyber Hub',
    description:
      'Efficient 3,800 sq. ft. commercial unit suited for fintech or design studios. Flooded with northern daylight, featuring acoustic glass meeting pods, raised flooring, dedicated server room, and basement parking passes for 12 vehicles.',
    listingType: 'sale',
    propertyType: 'commercial',
    status: 'available',
    price: 72000000, // ₹7.2 Cr
    areaSqFt: 3800,
    bedrooms: 0,
    bathrooms: 2,
    city: 'Gurugram',
    state: 'Haryana',
    address: 'Tower 4, DLF Phase 2, Cyber City',
    postalCode: '122002',
    latitude: 28.4946,
    longitude: 77.0888,
    isFeatured: false,
    agentEmail: 'meera.nair@propnest.example',
    media: [MEDIA.commercialOffice, MEDIA.penthouseTerrace],
    amenities: ['24-7-security', 'covered-parking', 'power-backup', 'high-speed-elevators', 'ev-charging', 'fiber-ready'],
  },
  {
    slug: 'jubilee-hills-architectural-plot-hyderabad',
    title: 'Prime 4,200 Sq. Ft. Residential Plot, Jubilee Hills',
    description:
      'Rare flat rectangular plot nestled on a quiet tree-lined lane in Jubilee Hills. Surrounded by completed luxury residences with municipal water, underground power line, and wide 40-foot approach road. Ideal for a custom family home.',
    listingType: 'sale',
    propertyType: 'plot',
    status: 'available',
    price: 98000000, // ₹9.8 Cr
    areaSqFt: 4200,
    bedrooms: 0,
    bathrooms: 0,
    city: 'Hyderabad',
    state: 'Telangana',
    address: 'Road No. 45, Jubilee Hills',
    postalCode: '500033',
    latitude: 17.4319,
    longitude: 78.4071,
    isFeatured: false,
    agentEmail: 'rohan.kulkarni@propnest.example',
    media: [MEDIA.residentialPlot, MEDIA.courtyardVilla],
    amenities: ['24-7-security', 'landscaped-gardens', 'rainwater-harvesting', 'vaastu-compliant'],
  },
  {
    slug: 'koregaon-park-garden-2bhk-pune',
    title: 'Serene 2 BHK Garden Residence, Koregaon Park',
    description:
      'Quiet ground-plus-one boutique apartment framed by rain trees and private veranda seating. Ideal for executives relocating to Pune, featuring warm timber accents, cross-ventilated kitchen, high-speed fiber, and gated street access.',
    listingType: 'rent',
    propertyType: 'apartment',
    status: 'available',
    price: 92000, // ₹92,000 / mo
    areaSqFt: 1420,
    bedrooms: 2,
    bathrooms: 2,
    city: 'Pune',
    state: 'Maharashtra',
    address: 'Lane 7, Koregaon Park',
    postalCode: '411001',
    latitude: 18.5362,
    longitude: 73.8939,
    isFeatured: false,
    agentEmail: 'ananya.deshmukh@propnest.example',
    media: [MEDIA.penthouseTerrace, MEDIA.skylineApt],
    amenities: ['24-7-security', 'covered-parking', 'power-backup', 'landscaped-gardens', 'fiber-ready'],
  },
  {
    slug: 'baner-hill-villa-pune',
    title: '4 BHK Contemporary Villa near Baner Hills',
    description:
      'Private gated villa offering unobstructed hillside views, double-height courtyard skylight, shaded parking for three cars, home theatre room, and solar-ready roof slab. Walking distance to international schools and arterial IT corridors.',
    listingType: 'sale',
    propertyType: 'villa',
    status: 'sold',
    price: 42000000, // ₹4.2 Cr
    areaSqFt: 3900,
    bedrooms: 4,
    bathrooms: 4,
    city: 'Pune',
    state: 'Maharashtra',
    address: 'Sus-Pashan Link Road, Baner',
    postalCode: '411045',
    latitude: 18.559,
    longitude: 73.7868,
    isFeatured: false,
    agentEmail: 'ananya.deshmukh@propnest.example',
    media: [MEDIA.heroVilla, MEDIA.courtyardVilla],
    amenities: ['24-7-security', 'covered-parking', 'power-backup', 'clubhouse', 'landscaped-gardens', 'rainwater-harvesting', 'vaastu-compliant'],
  },
  {
    slug: 'financial-district-retail-office-hyderabad',
    title: 'Corner Commercial Showroom at Financial District',
    description:
      'Ground-level high-visibility corner commercial space with 22-foot ceiling clearance, wrap-around glass frontage, dedicated loading dock, and customer parking apron. Currently leased to an institutional wealth advisory team.',
    listingType: 'rent',
    propertyType: 'commercial',
    status: 'available',
    price: 680000, // ₹6.8 Lakh / mo
    areaSqFt: 4600,
    bedrooms: 0,
    bathrooms: 3,
    city: 'Hyderabad',
    state: 'Telangana',
    address: 'Nanakramguda, Financial District',
    postalCode: '500032',
    latitude: 17.4178,
    longitude: 78.3426,
    isFeatured: false,
    agentEmail: 'rohan.kulkarni@propnest.example',
    media: [MEDIA.commercialOffice, MEDIA.residentialPlot],
    amenities: ['24-7-security', 'covered-parking', 'power-backup', 'high-speed-elevators', 'ev-charging', 'fiber-ready'],
  },
];

async function seed() {
  console.log('Seeding PropNest Estates database...');

  // 1. Amenities
  for (const a of AMENITY_SEED) {
    await db
      .insert(amenities)
      .values(a)
      .onConflictDoNothing({ target: amenities.slug });
  }
  const allAmenities = await db.select().from(amenities);
  const amenityBySlug = new Map(allAmenities.map((a) => [a.slug, a.id]));

  // 2. Agents
  for (const agent of AGENT_SEED) {
    await db
      .insert(users)
      .values(agent)
      .onConflictDoNothing({ target: users.email });
  }
  const allAgents = await db.select().from(users);
  const agentByEmail = new Map(allAgents.map((u) => [u.email, u.id]));

  // 3. Properties, Media, and Amenity Links
  for (const prop of PROPERTY_SEED) {
    const agentId = agentByEmail.get(prop.agentEmail) ?? null;
    await db
      .insert(properties)
      .values({
        slug: prop.slug,
        title: prop.title,
        description: prop.description,
        listingType: prop.listingType,
        propertyType: prop.propertyType,
        status: prop.status,
        price: prop.price,
        areaSqFt: prop.areaSqFt,
        bedrooms: prop.bedrooms,
        bathrooms: prop.bathrooms,
        city: prop.city,
        state: prop.state,
        address: prop.address,
        postalCode: prop.postalCode,
        latitude: prop.latitude,
        longitude: prop.longitude,
        isFeatured: prop.isFeatured,
        agentId,
      })
      .onConflictDoNothing({ target: properties.slug });

    const [row] = await db
      .select()
      .from(properties)
      .where(eq(properties.slug, prop.slug));

    if (!row) continue;

    // Seed media only if none exist for this property
    const existingMedia = await db
      .select()
      .from(propertyMedia)
      .where(eq(propertyMedia.propertyId, row.id));
    if (existingMedia.length === 0) {
      await db.insert(propertyMedia).values(
        prop.media.map((url, idx) => ({
          propertyId: row.id,
          url,
          mediaType: 'image',
          isPrimary: idx === 0,
          sortOrder: idx,
        })),
      );
    }

    // Seed amenity join rows idempotently
    for (const slug of prop.amenities) {
      const amenityId = amenityBySlug.get(slug);
      if (amenityId) {
        await db
          .insert(propertyAmenities)
          .values({ propertyId: row.id, amenityId })
          .onConflictDoNothing();
      }
    }
  }

  // 4. Seed realistic sample inquiries if table is empty
  const existingInquiries = await db.select().from(inquiries);
  if (existingInquiries.length === 0) {
    const firstProps = await db.select().from(properties).limit(4);
    if (firstProps.length >= 4) {
      await db.insert(inquiries).values([
        {
          propertyId: firstProps[0].id,
          name: 'Vikramaditya Mehta',
          email: 'vikram.mehta@example.in',
          phone: '+91 98200 12345',
          message: 'Interested in scheduling a private walkthrough this Saturday morning.',
          status: 'new',
        },
        {
          propertyId: firstProps[1].id,
          name: 'Kavita Rao',
          email: 'kavita.rao@example.in',
          phone: '+91 99001 55678',
          message: 'Please share the floor plan and annual maintenance charges for the villa.',
          status: 'contacted',
        },
        {
          propertyId: firstProps[2].id,
          name: 'Siddharth Bansal',
          email: 's.bansal@example.in',
          phone: '+91 98111 77890',
          message: 'Looking for a 5-year lease term with a 3-year lock-in. Is fit-out period negotiable?',
          status: 'visited',
        },
        {
          propertyId: firstProps[3].id,
          name: 'Neha Krishnan',
          email: 'neha.k@example.in',
          phone: '+91 97400 22334',
          message: 'Can you confirm the carpet area versus super built-up area and parking allocation?',
          status: 'new',
        },
      ]);
    }
  }

  console.log('Seed completed successfully.');
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
