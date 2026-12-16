/* =========================================================
   SAMPLE DATA — all listings, names, prices and numbers are
   dummy examples for the Phase 1 demo. Phase 2 will load
   real listings from the database instead of this file.
   ========================================================= */

// Landmarks used to compute "distance to" on every listing
window.LANDMARKS = {
  airport: { lat: 11.0300, lng: 77.0434 },   // Coimbatore International Airport
  railway: { lat: 10.9960, lng: 76.9670 },   // Coimbatore Junction
  itparks: [
    { name: "Tidel Park", lat: 11.0306, lng: 77.0270 },
    { name: "KGISL / Saravanampatti IT corridor", lat: 11.0780, lng: 77.0010 }
  ]
};

// price units: plotPerCent in ₹ lakh / cent, homePerSqft in ₹ / sq.ft — indicative sample figures
window.LOCALITIES = [
  { id: "saravanampatti", en: "Saravanampatti", ta: "சரவணம்பட்டி", zone: "north", lat: 11.0790, lng: 77.0000, rating: 4.4, plotPerCent: 17, homePerSqft: 5600,
    known: { en: "IT corridor, colleges, new gated villas", ta: "IT வழித்தடம், கல்லூரிகள், புதிய நுழைவாயில் வில்லாக்கள்" },
    conn: { en: "Sathy Road, close to Avinashi Road and airport", ta: "சத்தி சாலை, அவிநாசி சாலை மற்றும் விமான நிலையம் அருகில்" } },
  { id: "peelamedu", en: "Peelamedu", ta: "பீளமேடு", zone: "east", lat: 11.0300, lng: 77.0020, rating: 4.5, plotPerCent: 28, homePerSqft: 7200,
    known: { en: "PSG, Fun Mall, established neighbourhood", ta: "PSG, ஃபன் மால், நிலைபெற்ற குடியிருப்பு" },
    conn: { en: "On Avinashi Road, 5 km to airport", ta: "அவிநாசி சாலையில், விமான நிலையத்திற்கு 5 கி.மீ" } },
  { id: "rs-puram", en: "RS Puram", ta: "ஆர்.எஸ். புரம்", zone: "central", lat: 11.0100, lng: 76.9490, rating: 4.7, plotPerCent: 55, homePerSqft: 9800,
    known: { en: "Premium old Kovai, DB Road shopping, schools", ta: "பிரீமியம் பழைய கோவை, DB சாலை கடைகள், பள்ளிகள்" },
    conn: { en: "Centre of city, 3 km to junction", ta: "நகரின் மையம், சந்திப்புக்கு 3 கி.மீ" } },
  { id: "gandhipuram", en: "Gandhipuram", ta: "காந்திபுரம்", zone: "central", lat: 11.0170, lng: 76.9670, rating: 4.2, plotPerCent: 45, homePerSqft: 8200,
    known: { en: "Bus stands, commercial hub, Cross Cut Road", ta: "பேருந்து நிலையங்கள், வணிக மையம், கிராஸ் கட் சாலை" },
    conn: { en: "Main bus hub, flyover to Avinashi Road", ta: "முக்கிய பேருந்து மையம், அவிநாசி சாலை மேம்பாலம்" } },
  { id: "vadavalli", en: "Vadavalli", ta: "வடவள்ளி", zone: "west", lat: 11.0270, lng: 76.9030, rating: 4.5, plotPerCent: 16, homePerSqft: 5800,
    known: { en: "Agricultural University, Marudhamalai views, calm", ta: "வேளாண் பல்கலைக்கழகம், மருதமலை காட்சி, அமைதி" },
    conn: { en: "Marudhamalai Road, Siruvani water belt", ta: "மருதமலை சாலை, சிறுவாணி தண்ணீர் பகுதி" } },
  { id: "singanallur", en: "Singanallur", ta: "சிங்காநல்லூர்", zone: "east", lat: 10.9990, lng: 77.0320, rating: 4.1, plotPerCent: 20, homePerSqft: 5400,
    known: { en: "Lake, Trichy Road access, affordable flats", ta: "ஏரி, திருச்சி சாலை அணுகல், மலிவு வீடுகள்" },
    conn: { en: "Trichy Road, Singanallur bus stand", ta: "திருச்சி சாலை, சிங்காநல்லூர் பேருந்து நிலையம்" } },
  { id: "kalapatti", en: "Kalapatti", ta: "காளப்பட்டி", zone: "north", lat: 11.0790, lng: 77.0400, rating: 4.3, plotPerCent: 18, homePerSqft: 5200,
    known: { en: "Near airport, gated plot layouts, colleges", ta: "விமான நிலையம் அருகில், நுழைவாயில் மனைப் பிரிவுகள், கல்லூரிகள்" },
    conn: { en: "Between Sathy Road and Avinashi Road", ta: "சத்தி சாலை, அவிநாசி சாலை இடையே" } },
  { id: "thudiyalur", en: "Thudiyalur", ta: "துடியலூர்", zone: "north", lat: 11.0820, lng: 76.9420, rating: 4.2, plotPerCent: 14, homePerSqft: 4600,
    known: { en: "Affordable houses, Mettupalayam Road", ta: "மலிவு வீடுகள், மேட்டுப்பாளையம் சாலை" },
    conn: { en: "Mettupalayam Road, towards Ooty", ta: "மேட்டுப்பாளையம் சாலை, ஊட்டி நோக்கி" } },
  { id: "saibaba-colony", en: "Saibaba Colony", ta: "சாய்பாபா காலனி", zone: "central", lat: 11.0250, lng: 76.9440, rating: 4.6, plotPerCent: 42, homePerSqft: 8600,
    known: { en: "Quiet residential, temples, hospitals", ta: "அமைதியான குடியிருப்பு, கோயில்கள், மருத்துவமனைகள்" },
    conn: { en: "NSR Road, close to RS Puram", ta: "NSR சாலை, ஆர்.எஸ். புரம் அருகில்" } },
  { id: "race-course", en: "Race Course", ta: "ரேஸ் கோர்ஸ்", zone: "central", lat: 10.9990, lng: 76.9760, rating: 4.8, plotPerCent: 65, homePerSqft: 11000,
    known: { en: "Heritage streets, walking track, premium apartments", ta: "பாரம்பரியத் தெருக்கள், நடைப்பாதை, பிரீமியம் அடுக்குமாடிகள்" },
    conn: { en: "Heart of the city, 2 km to Coimbatore Junction", ta: "நகரின் இதயம், கோவை சந்திப்புக்கு 2 கி.மீ" } },
  { id: "marudhamalai-road", en: "Marudhamalai Road", ta: "மருதமலை சாலை", zone: "west", lat: 11.0330, lng: 76.9250, rating: 4.5, plotPerCent: 22, homePerSqft: 6400,
    known: { en: "Hill-view homes, clean air, Bharathiar University", ta: "மலைக்காட்சி வீடுகள், தூய காற்று, பாரதியார் பல்கலைக்கழகம்" },
    conn: { en: "Towards Vadavalli and Marudhamalai temple, Siruvani water", ta: "வடவள்ளி, மருதமலை கோயில் நோக்கி, சிறுவாணி தண்ணீர்" } },
  { id: "neelambur", en: "Neelambur", ta: "நீலம்பூர்", zone: "east", lat: 11.0580, lng: 77.0880, rating: 4.2, plotPerCent: 12, homePerSqft: 4800,
    known: { en: "DTCP plots near L&T bypass, high appreciation", ta: "L&T புறவழிச் சாலை அருகே DTCP மனைகள், அதிக மதிப்பு உயர்வு" },
    conn: { en: "Avinashi Road, Salem–Kochi highway junction", ta: "அவிநாசி சாலை, சேலம்–கொச்சி நெடுஞ்சாலை சந்திப்பு" } },
  { id: "avinashi-road", en: "Avinashi Road", ta: "அவிநாசி சாலை", zone: "east", lat: 11.0280, lng: 77.0150, rating: 4.5, plotPerCent: 35, homePerSqft: 8000,
    known: { en: "Main business corridor, malls, hotels", ta: "முக்கிய வணிக வழித்தடம், மால்கள், ஹோட்டல்கள்" },
    conn: { en: "Flyover corridor straight to airport", ta: "விமான நிலையத்திற்கு நேரடி மேம்பால வழித்தடம்" } },
  { id: "trichy-road", en: "Trichy Road", ta: "திருச்சி சாலை", zone: "south", lat: 10.9950, lng: 76.9950, rating: 4.3, plotPerCent: 25, homePerSqft: 6200,
    known: { en: "Ramanathapuram, hospitals, steady demand", ta: "ராமநாதபுரம், மருத்துவமனைகள், நிலையான தேவை" },
    conn: { en: "NH 81, towards Singanallur and Sulur", ta: "NH 81, சிங்காநல்லூர், சூலூர் நோக்கி" } },
  { id: "kovaipudur", en: "Kovaipudur", ta: "கோவைப்புதூர்", zone: "south", lat: 10.9440, lng: 76.9330, rating: 4.4, plotPerCent: 15, homePerSqft: 5000,
    known: { en: "Hills, cool weather, independent houses", ta: "மலைகள், குளிர்ந்த காலநிலை, தனி வீடுகள்" },
    conn: { en: "Palakkad Road side, Siruvani water", ta: "பாலக்காடு சாலைப் பகுதி, சிறுவாணி தண்ணீர்" } },
  { id: "ganapathy", en: "Ganapathy", ta: "கணபதி", zone: "north", lat: 11.0400, lng: 76.9750, rating: 4.1, plotPerCent: 24, homePerSqft: 5900,
    known: { en: "Sathy Road residential, markets", ta: "சத்தி சாலை குடியிருப்பு, சந்தைகள்" },
    conn: { en: "Close to Gandhipuram", ta: "காந்திபுரம் அருகில்" } },
  { id: "kinathukadavu", en: "Kinathukadavu", ta: "கிணத்துக்கடவு", zone: "south", lat: 10.8200, lng: 77.0150, rating: 4.0, plotPerCent: 4, homePerSqft: 3600,
    known: { en: "Low-budget DTCP plots, farm land", ta: "குறைந்த பட்ஜெட் DTCP மனைகள், விவசாய நிலம்" },
    conn: { en: "Pollachi Road (NH 209)", ta: "பொள்ளாச்சி சாலை (NH 209)" } },
  { id: "annur", en: "Annur", ta: "அன்னூர்", zone: "north", lat: 11.2320, lng: 77.1050, rating: 4.0, plotPerCent: 6, homePerSqft: 3800,
    known: { en: "Investment plots, growing township", ta: "முதலீட்டு மனைகள், வளரும் நகரம்" },
    conn: { en: "Sathy Road, towards Mettupalayam", ta: "சத்தி சாலை, மேட்டுப்பாளையம் நோக்கி" } },
  { id: "vilankurichi", en: "Vilankurichi", ta: "விளாங்குறிச்சி", zone: "east", lat: 11.0650, lng: 77.0200, rating: 4.3, plotPerCent: 19, homePerSqft: 5500,
    known: { en: "Next to Tidel Park, new apartments", ta: "டைடல் பூங்கா அருகில், புதிய அடுக்குமாடிகள்" },
    conn: { en: "Vilankurichi Road, Peelamedu link", ta: "விளாங்குறிச்சி சாலை, பீளமேடு இணைப்பு" } },
  { id: "sundarapuram", en: "Sundarapuram", ta: "சுந்தராபுரம்", zone: "south", lat: 10.9580, lng: 76.9700, rating: 4.0, plotPerCent: 13, homePerSqft: 4500,
    known: { en: "Affordable family homes, Pollachi Road", ta: "மலிவு குடும்ப வீடுகள், பொள்ளாச்சி சாலை" },
    conn: { en: "Near Podanur junction", ta: "போத்தனூர் சந்திப்பு அருகில்" } }
];

/*
  Listing fields
  purpose: buy | rent      type: plot | house | villa | apartment | commercial | pg | farm
  price: ₹ (rent = per month)  plotCents / areaSqft as applicable
  water: siruvani | borewell | corporation   approval: DTCP | RERA
*/
window.LISTINGS = [
  { id: "KR1001", purpose: "buy", type: "plot", locality: "saravanampatti", project: "Green Meadows Layout", price: 5250000, plotCents: 3.0, facing: "N", approval: ["DTCP","RERA"], water: ["borewell","corporation"], roadFt: 30, soil: "red", status: "ready", postedBy: "builder", amenities: ["gated","park","compound","ebline","security"], verified: true, featured: true, days: 3, lat: 11.0835, lng: 77.0050 },
  { id: "KR1002", purpose: "buy", type: "house", locality: "thudiyalur", price: 3470000, bhk: 2, baths: 2, areaSqft: 650, plotCents: 1.49, facing: "E", approval: ["DTCP"], water: ["borewell"], roadFt: 20, status: "under", postedBy: "owner", furnishing: "unfurnished", amenities: ["parking","ebline"], verified: true, days: 5, lat: 11.0850, lng: 76.9380 },
  { id: "KR1003", purpose: "buy", type: "villa", locality: "vadavalli", project: "Marudham Villas", price: 12500000, bhk: 3, baths: 3, areaSqft: 1850, plotCents: 4.2, facing: "E", approval: ["DTCP","RERA"], water: ["siruvani","borewell"], roadFt: 30, status: "ready", postedBy: "builder", furnishing: "semi", amenities: ["gated","parking","power","park","security","vastu","club"], verified: true, featured: true, days: 8, lat: 11.0310, lng: 76.8980 },
  { id: "KR1004", purpose: "buy", type: "apartment", locality: "peelamedu", project: "Skyline Residency", price: 8900000, bhk: 3, baths: 3, areaSqft: 1420, facing: "N", approval: ["RERA"], water: ["corporation","borewell"], roadFt: 40, status: "ready", postedBy: "dealer", furnishing: "semi", amenities: ["lift","parking","power","security","club"], verified: true, featured: true, days: 2, lat: 11.0280, lng: 77.0060 },
  { id: "KR1005", purpose: "buy", type: "plot", locality: "kinathukadavu", price: 1100000, plotCents: 3.44, facing: "W", approval: ["DTCP"], water: ["borewell"], roadFt: 30, soil: "red", status: "ready", postedBy: "owner", amenities: ["ebline","compound"], verified: false, days: 28, lat: 10.8250, lng: 77.0200 },
  { id: "KR1006", purpose: "buy", type: "plot", locality: "kalapatti", project: "Aero Gardens", price: 6400000, plotCents: 3.39, facing: "N", approval: ["DTCP","RERA"], water: ["borewell","corporation"], roadFt: 30, soil: "red", status: "ready", postedBy: "owner", amenities: ["gated","park","security","vastu"], verified: true, featured: true, days: 30, lat: 11.0760, lng: 77.0450 },
  { id: "KR1007", purpose: "buy", type: "apartment", locality: "rs-puram", project: "DB Road Heights", price: 16500000, bhk: 3, baths: 3, areaSqft: 1680, facing: "E", approval: ["RERA"], water: ["siruvani"], roadFt: 40, status: "under", postedBy: "builder", furnishing: "unfurnished", amenities: ["lift","parking","power","security","club","vastu"], verified: true, featured: true, days: 6, lat: 11.0090, lng: 76.9510 },
  { id: "KR1008", purpose: "buy", type: "house", locality: "kovaipudur", price: 7800000, bhk: 3, baths: 2, areaSqft: 1500, plotCents: 4.5, facing: "NE", approval: ["DTCP"], water: ["siruvani","borewell"], roadFt: 20, status: "ready", postedBy: "owner", furnishing: "semi", amenities: ["parking","compound","ebline","vastu"], verified: true, days: 12, lat: 10.9460, lng: 76.9300 },
  { id: "KR1009", purpose: "buy", type: "plot", locality: "annur", project: "Silver Fields", price: 1650000, plotCents: 2.75, facing: "S", approval: ["DTCP","RERA"], water: ["borewell"], roadFt: 30, soil: "black", status: "ready", postedBy: "builder", amenities: ["gated","park","ebline"], verified: true, days: 15, lat: 11.2300, lng: 77.1000 },
  { id: "KR1010", purpose: "buy", type: "villa", locality: "kalapatti", project: "Airport Avenue Villas", price: 9600000, bhk: 3, baths: 3, areaSqft: 1600, plotCents: 3.0, facing: "N", approval: ["DTCP","RERA"], water: ["borewell","corporation"], roadFt: 30, status: "new", postedBy: "builder", furnishing: "unfurnished", amenities: ["gated","parking","power","park","security","club"], verified: true, featured: true, days: 1, lat: 11.0740, lng: 77.0380 },
  { id: "KR1011", purpose: "buy", type: "apartment", locality: "singanallur", price: 4200000, bhk: 2, baths: 2, areaSqft: 980, facing: "W", approval: ["RERA"], water: ["corporation"], roadFt: 30, status: "ready", postedBy: "owner", furnishing: "full", amenities: ["lift","parking","power"], verified: false, days: 9, lat: 10.9980, lng: 77.0350 },
  { id: "KR1012", purpose: "buy", type: "commercial", locality: "gandhipuram", price: 21000000, areaSqft: 1800, facing: "E", approval: ["DTCP"], water: ["corporation"], roadFt: 60, status: "ready", postedBy: "dealer", furnishing: "unfurnished", amenities: ["parking","power","lift"], verified: true, days: 20, lat: 11.0160, lng: 76.9690 },
  { id: "KR1013", purpose: "buy", type: "farm", locality: "kinathukadavu", price: 7500000, plotCents: 100, facing: "E", approval: [], water: ["borewell"], roadFt: 20, soil: "black", status: "ready", postedBy: "owner", amenities: ["ebline"], verified: false, days: 40, lat: 10.8100, lng: 77.0300 },
  { id: "KR1014", purpose: "buy", type: "plot", locality: "vadavalli", price: 4800000, plotCents: 3.0, facing: "E", approval: ["DTCP"], water: ["siruvani"], roadFt: 23, soil: "red", status: "ready", postedBy: "owner", amenities: ["ebline","compound"], verified: true, days: 4, lat: 11.0250, lng: 76.9060 },
  { id: "KR1015", purpose: "buy", type: "apartment", locality: "vilankurichi", project: "Tidel View Apartments", price: 6100000, bhk: 2, baths: 2, areaSqft: 1120, facing: "N", approval: ["RERA"], water: ["corporation","borewell"], roadFt: 40, status: "new", postedBy: "builder", furnishing: "unfurnished", amenities: ["lift","parking","power","security","club","park"], verified: true, days: 2, lat: 11.0640, lng: 77.0230 },
  { id: "KR1016", purpose: "buy", type: "house", locality: "sundarapuram", price: 5200000, bhk: 2, baths: 2, areaSqft: 1050, plotCents: 2.5, facing: "S", approval: ["DTCP"], water: ["corporation","borewell"], roadFt: 20, status: "ready", postedBy: "dealer", furnishing: "unfurnished", amenities: ["parking","ebline"], verified: false, days: 18, lat: 10.9570, lng: 76.9720 },
  { id: "KR1017", purpose: "buy", type: "house", locality: "saibaba-colony", price: 18500000, bhk: 4, baths: 4, areaSqft: 2600, plotCents: 5.0, facing: "E", approval: ["DTCP"], water: ["siruvani","borewell"], roadFt: 30, status: "ready", postedBy: "owner", furnishing: "semi", amenities: ["parking","compound","power","vastu"], verified: true, featured: true, days: 7, lat: 11.0260, lng: 76.9420 },
  { id: "KR1018", purpose: "buy", type: "apartment", locality: "race-course", project: "Heritage Court", price: 19500000, bhk: 3, baths: 3, areaSqft: 1750, facing: "E", approval: ["RERA"], water: ["siruvani","corporation"], roadFt: 40, status: "ready", postedBy: "owner", furnishing: "semi", amenities: ["lift","parking","power","security","vastu"], verified: true, featured: true, days: 2, lat: 11.0000, lng: 76.9740 },
  { id: "KR1019", purpose: "buy", type: "plot", locality: "neelambur", project: "Highway Gardens", price: 3300000, plotCents: 2.75, facing: "N", approval: ["DTCP"], water: ["borewell"], roadFt: 30, soil: "red", status: "ready", postedBy: "owner", amenities: ["gated","ebline","compound"], verified: true, days: 6, lat: 11.0600, lng: 77.0850 },
  { id: "KR1020", purpose: "buy", type: "villa", locality: "marudhamalai-road", project: "Hillview Homes", price: 11200000, bhk: 3, baths: 3, areaSqft: 1700, plotCents: 3.5, facing: "E", approval: ["DTCP","RERA"], water: ["siruvani","borewell"], roadFt: 30, status: "under", postedBy: "builder", furnishing: "unfurnished", amenities: ["gated","parking","power","park","security","vastu"], verified: true, days: 9, lat: 11.0340, lng: 76.9220 },
  // Rentals
  { id: "KR2001", purpose: "rent", type: "apartment", locality: "peelamedu", price: 18000, bhk: 2, baths: 2, areaSqft: 1050, facing: "E", approval: ["RERA"], water: ["corporation","borewell"], roadFt: 30, status: "ready", postedBy: "owner", furnishing: "semi", amenities: ["lift","parking","power","security"], verified: true, featured: true, days: 1, lat: 11.0320, lng: 77.0000 },
  { id: "KR2002", purpose: "rent", type: "house", locality: "saravanampatti", price: 14000, bhk: 2, baths: 1, areaSqft: 900, facing: "N", approval: ["DTCP"], water: ["borewell"], roadFt: 20, status: "ready", postedBy: "owner", furnishing: "unfurnished", amenities: ["parking"], verified: true, days: 3, lat: 11.0770, lng: 76.9980 },
  { id: "KR2003", purpose: "rent", type: "villa", locality: "vadavalli", price: 32000, bhk: 3, baths: 3, areaSqft: 1800, facing: "E", approval: ["DTCP"], water: ["siruvani"], roadFt: 30, status: "ready", postedBy: "dealer", furnishing: "full", amenities: ["gated","parking","power","park","security"], verified: true, days: 6, lat: 11.0290, lng: 76.9000 },
  { id: "KR2004", purpose: "rent", type: "pg", locality: "saravanampatti", price: 7500, areaSqft: 150, facing: "N", approval: [], water: ["borewell"], roadFt: 20, status: "ready", postedBy: "owner", furnishing: "full", amenities: ["power","security"], verified: false, days: 2, lat: 11.0800, lng: 77.0020 },
  { id: "KR2005", purpose: "rent", type: "commercial", locality: "avinashi-road", price: 85000, areaSqft: 1500, facing: "N", approval: ["DTCP"], water: ["corporation"], roadFt: 80, status: "ready", postedBy: "dealer", furnishing: "semi", amenities: ["parking","lift","power","security"], verified: true, featured: true, days: 10, lat: 11.0290, lng: 77.0170 },
  { id: "KR2006", purpose: "rent", type: "apartment", locality: "trichy-road", price: 12500, bhk: 2, baths: 2, areaSqft: 950, facing: "W", approval: ["RERA"], water: ["corporation"], roadFt: 30, status: "ready", postedBy: "owner", furnishing: "unfurnished", amenities: ["lift","parking"], verified: false, days: 14, lat: 10.9960, lng: 76.9930 },
  { id: "KR2007", purpose: "rent", type: "house", locality: "ganapathy", price: 11000, bhk: 2, baths: 1, areaSqft: 850, facing: "S", approval: ["DTCP"], water: ["corporation","borewell"], roadFt: 20, status: "ready", postedBy: "owner", furnishing: "unfurnished", amenities: ["parking"], verified: true, days: 5, lat: 11.0410, lng: 76.9770 },
  { id: "KR2008", purpose: "rent", type: "pg", locality: "peelamedu", price: 9000, areaSqft: 160, facing: "E", approval: [], water: ["corporation"], roadFt: 30, status: "ready", postedBy: "owner", furnishing: "full", amenities: ["power","security","lift"], verified: true, days: 4, lat: 11.0270, lng: 77.0040 }
];
