import type { Product } from "../data";
import type { MarketCode } from "../commerce";

// Guias de cauda longa (SEO + GEO). Cada guia responde a uma busca real com resposta direta,
// critérios de escolha, perguntas frequentes e SÓ produtos reais do catálogo (filtro abaixo).
// Data de revisão: atualizar `reviewed` quando o texto mudar.
export type Guide = {
  slug: string;
  eyebrow: string;
  title: string;
  metaTitle: string;
  description: string;
  markets: MarketCode[];
  answer: string;
  tips: { heading: string; body: string }[];
  faqs: { q: string; a: string }[];
  related: string[];
  reviewed: string;
  match: (product: Product) => boolean;
  /** Produtos cujo NOME casa com este padrão aparecem primeiro (evita a mesma vitrine em guias diferentes). */
  boost?: RegExp;
};

const text = (p: Product) => `${p.name} ${p.description || ""}`.toLowerCase();
const named = (p: Product, pattern: RegExp) => pattern.test(p.name);
const said = (p: Product, pattern: RegExp) => pattern.test(text(p));
const isDress = (p: Product) => p.category === "Dresses";
const longLength = (p: Product) => said(p, /\bmidi\b|\bmaxi\b|floor-length|\bgown\b/);
const plusSizes = /^(?:1XL|2XL|3XL|4XL|5XL|XXL|XXXL|1[4-9]\s?W|2[0-6]\s?W|US ?1[6-9]W?|US ?2[0-6]W)/i;

export const guides: Guide[] = [
  {
    slug: "winter-wedding-guest-dresses",
    boost: /velvet|lace|long sleeve/i,
    eyebrow: "WEDDING GUEST GUIDE",
    title: "Winter Wedding Guest Dresses",
    metaTitle: "Winter Wedding Guest Dresses: What to Wear",
    description: "What to wear to a winter wedding as a guest: velvet, satin and lace midi and maxi dresses in jewel tones, with tips on sleeves, fabrics and dress codes.",
    markets: ["US", "CA", "UK"],
    answer: "For a winter wedding, choose a midi or maxi dress in a substantial fabric — velvet, satin or lace — in a deep jewel tone such as emerald, burgundy, navy or plum. Add sleeves or a tailored coat for an outdoor ceremony, avoid white, ivory and anything that reads bridal, and match the length to the dress code on the invitation.",
    tips: [
      { heading: "Pick fabric before colour", body: "Velvet and heavier satin look right in winter light and keep you warmer between ceremony and reception. Lace works when it is lined and paired with a long or three-quarter sleeve." },
      { heading: "Let the dress code set the length", body: "Black tie points to floor-length; cocktail or formal leaves room for a midi. When the invitation is unclear, a midi in a rich fabric is the safest choice." },
      { heading: "Jewel tones over pastels", body: "Emerald, burgundy, sapphire, plum and deep navy photograph beautifully indoors. Black is widely accepted at evening winter weddings; keep it softened with velvet, satin or a coloured accessory." },
      { heading: "Plan the layer", body: "A tailored coat or wrap over a sleeveless dress is more polished than a cardigan. Closed-toe heels or slingbacks with sheer tights keep the look formal and warm." },
    ],
    faqs: [
      { q: "Can I wear black to a winter wedding?", a: "Yes — at evening and city weddings black is generally accepted. Choose a festive fabric such as velvet or satin and avoid anything that looks like workwear." },
      { q: "Is velvet appropriate for a wedding?", a: "Velvet is one of the most appropriate fabrics for autumn and winter weddings. A velvet midi or maxi in a jewel tone suits cocktail, formal and most black-tie-optional dress codes." },
      { q: "What colours should a winter wedding guest avoid?", a: "Avoid white, ivory, cream and very pale champagne, which can compete with the bride. Also check whether the couple has asked guests to avoid the wedding-party colour." },
    ],
    related: ["velvet-midi-dresses", "black-tie-wedding-guest-gowns", "lace-gowns-for-formal-weddings", "plus-size-formal-dresses"],
    reviewed: "2026-12-03",
    match: (p) => isDress(p) && longLength(p) && said(p, /velvet|satin|lace|long sleeve|long-sleeve/) && !said(p, /\bwhite\b|ivory|bridal/),
  },
  {
    slug: "summer-wedding-guest-dresses",
    boost: /floral|halter|chiffon/i,
    eyebrow: "WEDDING GUEST GUIDE",
    title: "Summer Wedding Guest Dresses",
    metaTitle: "Summer Wedding Guest Dresses (AU, NZ & Warm Climates)",
    description: "Summer wedding guest dresses for Australia, New Zealand and warm-weather weddings: floral, halter and satin midi and maxi dresses that stay cool and look elegant.",
    markets: ["AU", "NZ", "US"],
    answer: "For a summer wedding, choose a breathable midi or maxi dress in a light, fluid fabric — floral chiffon, satin or a lined lace — in a colour that is not white or ivory. Halter and slip necklines keep you cool outdoors; bring a light wrap for the evening and choose block heels or slingbacks if the ceremony is on grass or sand.",
    tips: [
      { heading: "Fluid fabrics win", body: "Satin, chiffon and lightweight floral prints move well and breathe. Avoid heavy velvet and anything unlined in strong sun." },
      { heading: "Colour and print", body: "Florals, soft greens, blues and warm terracotta read festive in daylight. Leave white, ivory and cream to the bride." },
      { heading: "Neckline for the heat", body: "Halter, one-shoulder and slip necklines are cooler than sleeves. Pack a light wrap for a breezy coastal reception." },
      { heading: "Shoes for the venue", body: "Garden, vineyard and beach venues call for block heels, low slingbacks or flat sandals so you are comfortable all day." },
    ],
    faqs: [
      { q: "What should I wear to a summer wedding in Australia?", a: "A light midi or maxi dress in a floral or satin fabric, comfortable heels for outdoor venues and a wrap for the evening. December to February weddings are often outdoors, so prioritise breathable fabrics." },
      { q: "Is a maxi dress too formal for a daytime wedding?", a: "No — a flowing maxi in a light fabric suits most daytime summer weddings. Keep accessories simple for day and add statement jewellery for an evening reception." },
      { q: "Can I wear a floral dress to a wedding?", a: "Yes. Floral prints are one of the most popular choices for spring and summer weddings, as long as the background is not white or ivory." },
    ],
    related: ["halter-maxi-dresses", "satin-slip-dresses", "christmas-day-outfits-for-summer", "slingback-heels-for-weddings"],
    reviewed: "2026-12-03",
    match: (p) => isDress(p) && longLength(p) && said(p, /floral|halter|satin|chiffon|slip|one-shoulder|one shoulder/) && !said(p, /velvet|\bwhite\b|ivory|bridal/),
  },
  {
    slug: "velvet-midi-dresses",
    eyebrow: "FABRIC GUIDE",
    title: "Velvet Midi Dresses for Parties and Winter Weddings",
    metaTitle: "Velvet Midi Dresses for Parties & Winter Weddings",
    description: "Velvet midi and maxi dresses in emerald, burgundy, plum and black for Christmas parties, winter weddings and New Year’s Eve, with styling and care tips.",
    markets: ["UK", "US", "CA"],
    answer: "A velvet midi dress is the most versatile piece for the winter party season: it reads formal enough for a wedding, festive enough for a Christmas party and still works for dinner. Choose a jewel tone, a cowl or V-neckline to soften the weight of the fabric and a slim heel to keep the line long.",
    tips: [
      { heading: "Jewel tones photograph best", body: "Emerald, burgundy and plum velvet catch the light; black velvet is the most versatile for repeat wear." },
      { heading: "Neckline balances the fabric", body: "Cowl, V and halter necklines keep velvet from feeling heavy. A bias-cut or slip silhouette drapes better than a stiff shape." },
      { heading: "Accessories stay minimal", body: "Velvet already has texture — pair it with gold jewellery, a small bag and a pointed slingback or pump." },
      { heading: "Care", body: "Hang velvet rather than folding it, steam instead of ironing, and follow the care label on each product page." },
    ],
    faqs: [
      { q: "Is a velvet dress appropriate for a Christmas party?", a: "Yes — velvet is the classic Christmas party fabric. A velvet midi works for office parties, dinners and evening events through New Year." },
      { q: "Can you wear velvet to a wedding?", a: "Velvet suits autumn and winter weddings, especially evening ceremonies. Avoid ivory or white velvet and choose a jewel tone or black." },
      { q: "How do I get creases out of velvet?", a: "Steam it from the inside or hang it in a steamy bathroom. Avoid pressing velvet directly with an iron, which can flatten the pile." },
    ],
    related: ["christmas-party-dresses", "winter-wedding-guest-dresses", "new-years-eve-sequin-dresses", "satin-slip-dresses"],
    reviewed: "2026-12-03",
    match: (p) => said(p, /velvet/) && (isDress(p) || p.category === "Sets" || p.category === "Skirts"),
  },
  {
    slug: "christmas-party-dresses",
    boost: /velvet|sequin|cowl|red/i,
    eyebrow: "PARTY SEASON",
    title: "Christmas Party Dresses",
    metaTitle: "Christmas Party Dresses: Velvet, Satin & Sequins",
    description: "Christmas party dresses for the office party, dinner and drinks: velvet, satin and sequin styles in midi and mini lengths, plus what to wear for each dress code.",
    markets: ["UK", "US", "CA", "AU", "NZ"],
    answer: "For a Christmas party, choose one festive element — velvet, satin or sequins — in a silhouette you can move in. A satin or velvet midi suits office parties and dinners; sequins and metallics belong at evening and New Year events. In Australia and New Zealand, where Christmas falls in summer, swap velvet for satin, slip and halter dresses.",
    tips: [
      { heading: "Office party", body: "A satin midi, a velvet wrap dress or a satin blouse with a midi skirt is festive but still appropriate in front of colleagues." },
      { heading: "Evening party", body: "Go for sequins, a cowl-neck slip or a one-shoulder silhouette with a heel and a small bag." },
      { heading: "Southern-hemisphere Christmas", body: "If Christmas is hot where you are, choose satin, linen or floral fabrics and save velvet for winter." },
      { heading: "Repeat-wear thinking", body: "Pick a colour you will wear again — black, burgundy, emerald or navy — so the dress earns its place after December." },
    ],
    faqs: [
      { q: "What should I wear to a work Christmas party?", a: "A midi in satin or velvet, or a satin blouse with a tailored skirt or trousers. Keep hemlines and necklines in line with your workplace and add one festive accessory." },
      { q: "Are sequins too much for a Christmas party?", a: "Sequins are right for evening parties and New Year’s Eve. For an office party, choose a sequin top or a dress with subtle shimmer instead of full sequins." },
      { q: "What colour dress is best for Christmas?", a: "Red, burgundy, emerald, gold and black are the classic Christmas colours. Deep jewel tones look festive without feeling like fancy dress." },
    ],
    related: ["velvet-midi-dresses", "new-years-eve-sequin-dresses", "satin-slip-dresses", "christmas-day-outfits-for-summer"],
    reviewed: "2026-12-03",
    match: (p) => isDress(p) && said(p, /velvet|satin|sequin|glitter|metallic|sparkle|cowl/) && !said(p, /bridal/),
  },
  {
    slug: "new-years-eve-sequin-dresses",
    boost: /sequin|glitter|metallic/i,
    eyebrow: "NEW YEAR’S EVE",
    title: "Sequin Dresses for New Year’s Eve",
    metaTitle: "Sequin Dresses for New Year’s Eve",
    description: "Sequin, glitter and metallic dresses for New Year’s Eve parties and dinners, from slip minis to floor-length gowns, with tips on styling sparkle.",
    markets: ["US", "UK", "CA", "AU", "NZ"],
    answer: "New Year’s Eve is the one night where full sequins are always right. Choose a sequin slip, mini or gown in gold, silver, black or a jewel tone, keep jewellery minimal so the dress leads, and pick a heel you can stand in until midnight.",
    tips: [
      { heading: "Let one piece sparkle", body: "With a full sequin dress, keep the bag and shoes simple — satin or leather in black, gold or nude." },
      { heading: "Choose the length by venue", body: "A mini or midi works for parties and bars; a floor-length sequin gown suits black-tie dinners and galas." },
      { heading: "Check the lining", body: "A fully lined sequin dress is more comfortable all night. Product pages list materials for every style." },
    ],
    faqs: [
      { q: "What do you wear on New Year’s Eve?", a: "Something with sparkle or shine — sequins, metallics or satin — in a silhouette you can dance in. Black, gold and silver are the traditional colours." },
      { q: "How do I style a sequin dress?", a: "Keep accessories minimal: a simple heel, a small bag and one piece of jewellery. Let the sequins be the statement." },
    ],
    related: ["christmas-party-dresses", "black-tie-wedding-guest-gowns", "satin-slip-dresses", "velvet-midi-dresses"],
    reviewed: "2026-12-03",
    match: (p) => isDress(p) && said(p, /sequin|glitter|metallic|sparkle|beaded/),
  },
  {
    slug: "christmas-day-outfits-for-summer",
    boost: /linen|floral/i,
    eyebrow: "SOUTHERN-HEMISPHERE CHRISTMAS",
    title: "Christmas Day Outfits for a Summer Christmas",
    metaTitle: "Summer Christmas Day Outfits (Australia & New Zealand)",
    description: "What to wear on Christmas Day in Australia and New Zealand: linen, floral and satin dresses, rompers and matching sets for a hot-weather Christmas lunch.",
    markets: ["AU", "NZ"],
    answer: "For a summer Christmas Day, choose a breathable outfit that still feels special: a floral or satin midi, a linen romper or a matching set in a festive colour like red, green or white. Natural fibres and loose shapes keep you comfortable through a long lunch, and flat or block-heel sandals work for the backyard or the beach.",
    tips: [
      { heading: "Breathable first", body: "Linen, cotton blends and light satin stay cooler than synthetics in December heat." },
      { heading: "Festive without the cliché", body: "A red, emerald or white piece, or a floral print, nods to Christmas without a themed outfit." },
      { heading: "Plan for the whole day", body: "A romper or matching set moves from lunch to the beach; add a light layer for the evening." },
    ],
    faqs: [
      { q: "What do Australians wear on Christmas Day?", a: "Most Australians dress for summer — light dresses, linen, sets and sandals — with a festive colour or print for photos and lunch." },
      { q: "Can I wear a romper to Christmas lunch?", a: "Yes. A tailored or linen romper with sandals and gold jewellery is polished enough for a family lunch and comfortable in the heat." },
    ],
    related: ["linen-rompers-and-playsuits", "matching-sets-for-holidays", "summer-wedding-guest-dresses", "halter-maxi-dresses"],
    reviewed: "2026-12-03",
    match: (p) => (isDress(p) || p.category === "Playsuits" || p.category === "Sets") && said(p, /linen|floral|satin|halter|cotton|sundress|beach|resort/) && !said(p, /velvet|knit|sweater|wool/),
  },
  {
    slug: "black-tie-wedding-guest-gowns",
    boost: /gown/i,
    eyebrow: "DRESS CODE GUIDE",
    title: "Black-Tie Wedding Guest Gowns",
    metaTitle: "Black-Tie Wedding Guest Gowns & Formal Maxi Dresses",
    description: "Floor-length gowns and formal maxi dresses for black-tie and black-tie-optional weddings and galas, with dress-code rules and styling tips.",
    markets: ["US", "UK", "CA", "AU", "NZ"],
    answer: "Black tie means a floor-length gown for women guests. Choose an elegant fabric — satin, lace, sequins or crepe — in a colour other than white or ivory, keep the silhouette refined and finish with fine jewellery, a clutch-size bag and heels. For black tie optional, a floor-length gown is still the safest choice, though an elevated midi is accepted.",
    tips: [
      { heading: "Floor-length is the rule", body: "Black tie calls for a gown that reaches the floor or ankle. Black tie optional allows a dressy midi." },
      { heading: "Fabric signals formality", body: "Satin, lace, beading and sequins read formal; cotton and jersey do not." },
      { heading: "Colour etiquette", body: "Avoid white and ivory. Deep jewel tones, navy, black and metallics are all appropriate for evening." },
    ],
    faqs: [
      { q: "What does black tie mean for a woman guest?", a: "A floor-length evening gown in a formal fabric, with refined accessories. Cocktail dresses are generally too short for strict black tie." },
      { q: "Can I wear a midi dress to a black-tie-optional wedding?", a: "Yes, an elegant midi in a formal fabric is acceptable for black tie optional, though a floor-length gown is the more classic choice." },
    ],
    related: ["lace-gowns-for-formal-weddings", "winter-wedding-guest-dresses", "new-years-eve-sequin-dresses", "plus-size-formal-dresses"],
    reviewed: "2026-12-03",
    match: (p) => isDress(p) && said(p, /\bgown\b|floor-length|\bmaxi\b/) && said(p, /satin|lace|sequin|beaded|velvet|formal|evening/) && !said(p, /bridal/),
  },
  {
    slug: "lace-gowns-for-formal-weddings",
    eyebrow: "FORMAL OCCASIONS",
    title: "Lace Gowns for Mothers of the Bride and Formal Weddings",
    metaTitle: "Lace Gowns for Mother of the Bride & Formal Weddings",
    description: "Floor-length lace gowns with sleeves for mothers of the bride, mothers of the groom and formal wedding guests, in navy, sage, blush, light blue and black.",
    markets: ["US", "UK", "CA", "AU", "NZ"],
    answer: "A floor-length lace gown with a round neckline and short or long sleeves is the most classic choice for a mother of the bride or groom. Choose a colour that complements — rather than matches — the wedding party: navy, sage, blush, light blue and black are timeless, and a sheath shape keeps the look elegant and easy to wear.",
    tips: [
      { heading: "Coordinate with the wedding palette", body: "Ask the couple for their colours and choose a complementary shade. Avoid white and ivory." },
      { heading: "Sleeves and coverage", body: "Short or long lace sleeves give coverage for religious ceremonies and photos without extra layers." },
      { heading: "Comfort for a long day", body: "A sheath silhouette with some stretch is comfortable from ceremony to last dance. Check the Size Finder for that gown’s measurements." },
    ],
    faqs: [
      { q: "What colour should the mother of the bride wear?", a: "A shade that complements the wedding palette — navy, sage, blush, dusty blue and champagne-free neutrals are popular. Avoid white and ivory." },
      { q: "Should the mother of the bride wear a long or short dress?", a: "Follow the dress code: a floor-length gown for formal or evening weddings, a midi or tea-length dress for daytime or relaxed weddings." },
    ],
    related: ["black-tie-wedding-guest-gowns", "plus-size-formal-dresses", "winter-wedding-guest-dresses", "summer-wedding-guest-dresses"],
    reviewed: "2026-12-03",
    match: (p) => isDress(p) && named(p, /lace/i) && said(p, /\bgown\b|floor-length/),
  },
  {
    slug: "plus-size-formal-dresses",
    boost: /gown|lace/i,
    eyebrow: "EXTENDED SIZES",
    title: "Plus-Size Formal and Wedding Guest Dresses",
    metaTitle: "Plus-Size Formal & Wedding Guest Dresses (to 26W)",
    description: "Plus-size formal dresses, gowns and wedding guest dresses offered in extended sizes up to US 26W, with guidance on fit, fabric and measurements.",
    markets: ["US", "CA", "UK", "AU", "NZ"],
    answer: "These formal and occasion dresses are offered in extended sizes — XXL and 3XL, US 16 and many styles from US 14W to 26W, depending on the dress. Pick a fabric with structure or gentle stretch, a defined waist or empire line, and check each style’s Size Finder, which uses that dress’s own garment measurements rather than a generic chart.",
    tips: [
      { heading: "Measure, then choose", body: "Compare your bust, waist and hip to the measurements on each product page; sizes vary between styles." },
      { heading: "Fabric with structure", body: "Lined lace, crepe and satin with stretch hold their shape and drape smoothly." },
      { heading: "UK, AU and NZ sizing", body: "US 16W is roughly a UK/AU 20. Many styles list combined US/UK/EU sizes on the product page." },
    ],
    faqs: [
      { q: "What sizes are available?", a: "It depends on the style — many dresses run to XXL or 3XL and several gowns are offered from US 14W to 26W. The available sizes are listed on each product page." },
      { q: "How do I convert US W sizes to UK or Australian sizes?", a: "Add four to the US number as a guide (US 18W ≈ UK/AU 22), then confirm against the measurements on the product page." },
    ],
    related: ["lace-gowns-for-formal-weddings", "black-tie-wedding-guest-gowns", "winter-wedding-guest-dresses", "summer-wedding-guest-dresses"],
    reviewed: "2026-12-03",
    match: (p) => isDress(p) && (p.sizes || []).some((size) => plusSizes.test(size.trim())) && said(p, /gown|formal|wedding|evening|satin|lace|sequin|velvet|cocktail|party/),
  },
  {
    slug: "satin-slip-dresses",
    boost: /slip|cowl/i,
    eyebrow: "FABRIC GUIDE",
    title: "Satin Slip Dresses",
    metaTitle: "Satin Slip Dresses: Midi & Maxi Styles",
    description: "Satin slip, cowl-neck and bias-cut midi and maxi dresses for weddings, dinners and parties, with tips on layering satin for every season.",
    markets: ["US", "UK", "CA", "AU", "NZ"],
    answer: "A satin slip dress is the easiest way to look dressed up with almost no effort: the fabric does the work. Choose a midi or maxi with a cowl or V-neckline for weddings and dinners, layer a knit or tailored blazer over it in winter, and wear it alone with sandals in summer.",
    tips: [
      { heading: "Bias cut flatters", body: "Bias-cut satin drapes over the body rather than clinging; a cowl neckline adds softness." },
      { heading: "Layer for winter", body: "A fine knit, a long coat or a tailored jacket turns a satin slip into a cold-weather outfit." },
      { heading: "Underpinnings", body: "Seamless, skin-tone underwear keeps lines invisible in satin." },
    ],
    faqs: [
      { q: "Can you wear a satin slip dress to a wedding?", a: "Yes, in any colour other than white or ivory. A midi or maxi satin slip suits cocktail and formal dress codes." },
      { q: "How do you wear a slip dress in winter?", a: "Layer a fine-knit sweater or blazer, add a long coat and closed-toe heels or boots." },
    ],
    related: ["christmas-party-dresses", "summer-wedding-guest-dresses", "velvet-midi-dresses", "new-years-eve-sequin-dresses"],
    reviewed: "2026-12-03",
    match: (p) => isDress(p) && said(p, /satin/) && said(p, /slip|cowl|bias|\bmidi\b|\bmaxi\b/),
  },
  {
    slug: "halter-maxi-dresses",
    boost: /halter/i,
    eyebrow: "SILHOUETTE GUIDE",
    title: "Halter Maxi Dresses",
    metaTitle: "Halter Maxi Dresses for Summer, Weddings & Holidays",
    description: "Halter-neck maxi and midi dresses for summer weddings, holidays and evenings, with tips on choosing the right halter neckline and length.",
    markets: ["AU", "NZ", "US", "UK", "CA"],
    answer: "A halter maxi dress shows the shoulders, lengthens the neck and stays cool in the heat, which is why it is a summer-wedding and holiday favourite. Choose a fluid fabric that skims the body, a hem that just clears your shoes, and a supportive built-in bodice or lining if you prefer to go without a bra.",
    tips: [
      { heading: "Neckline types", body: "Classic halters tie at the neck; high halters and cut-in halters feel more modern and suit broader shoulders." },
      { heading: "Hem length", body: "A maxi should clear the floor in the heel you plan to wear — check the length in the product measurements." },
      { heading: "Day to night", body: "Flat sandals by day, a slingback and gold jewellery for the evening." },
    ],
    faqs: [
      { q: "Who suits a halter neckline?", a: "Halters flatter most shoulders; cut-in styles suit broad shoulders and classic tie halters suit narrow ones." },
      { q: "Is a halter maxi appropriate for a wedding?", a: "Yes, for summer, garden and beach weddings — choose a print or colour that is not white or ivory." },
    ],
    related: ["summer-wedding-guest-dresses", "christmas-day-outfits-for-summer", "matching-sets-for-holidays", "satin-slip-dresses"],
    reviewed: "2026-12-03",
    match: (p) => isDress(p) && said(p, /halter/) && said(p, /\bmaxi\b|\bmidi\b|floor-length/),
  },
  {
    slug: "linen-rompers-and-playsuits",
    eyebrow: "WARM-WEATHER GUIDE",
    title: "Linen Rompers and Playsuits",
    metaTitle: "Linen Rompers & Playsuits for Women",
    description: "Women’s linen rompers, playsuits and jumpsuits for holidays, warm-weather Christmas and summer weekends — breathable, polished one-piece outfits.",
    markets: ["AU", "NZ", "US"],
    answer: "A linen romper is a complete outfit in one piece: breathable in heat, polished enough for lunch and easy to pack. Choose a tailored or belted style for a sharper look, a relaxed one for the beach, and expect natural linen to soften and crease slightly with wear.",
    tips: [
      { heading: "Tailored vs relaxed", body: "Collars, belts and pleats make a romper city-ready; wide legs and wrap fronts feel more holiday." },
      { heading: "Linen care", body: "Wash cool, dry in the shade and steam. Light creasing is part of linen’s character." },
      { heading: "Romper or playsuit?", body: "The terms are interchangeable — romper is more common in the US, playsuit in the UK, Australia and New Zealand." },
    ],
    faqs: [
      { q: "What is the difference between a romper and a playsuit?", a: "None in practice: both describe a one-piece top and shorts. Romper is the US term; playsuit is used in the UK, Australia and New Zealand." },
      { q: "Is linen good for hot weather?", a: "Yes — linen is breathable, absorbs moisture and dries quickly, which makes it one of the best fabrics for heat." },
    ],
    related: ["christmas-day-outfits-for-summer", "matching-sets-for-holidays", "halter-maxi-dresses", "summer-wedding-guest-dresses"],
    reviewed: "2026-12-03",
    match: (p) => p.category === "Playsuits",
  },
  {
    slug: "matching-sets-for-holidays",
    eyebrow: "TRAVEL GUIDE",
    title: "Matching Sets for Holidays and Travel",
    metaTitle: "Women’s Matching Sets for Holidays & Travel",
    description: "Women’s two-piece matching sets for holidays, travel and summer weekends — co-ords you can wear together or split into separate outfits.",
    markets: ["AU", "NZ", "US", "UK", "CA"],
    answer: "A matching set packs two or three outfits into one purchase: wear the pieces together for a finished look, then split them with basics you already own. Choose a breathable fabric for warm destinations and a neutral or single colour if you want the most combinations.",
    tips: [
      { heading: "Count the outfits", body: "Together, top with jeans, skirt or trousers with a white tee — one set should give at least three looks." },
      { heading: "Pack light", body: "Sets in linen blends, knit and cotton roll well and need little ironing." },
      { heading: "Proportion", body: "Cropped top with high-waist bottoms, or a longer top with slim trousers, keeps the line balanced." },
    ],
    faqs: [
      { q: "Are matching sets in style?", a: "Yes — co-ords remain a staple because they look polished with no styling effort and can be worn as separates." },
      { q: "What should I pack for a beach holiday?", a: "One or two matching sets, a romper, a maxi dress for the evening, flat sandals and a light layer cover most beach-holiday days." },
    ],
    related: ["linen-rompers-and-playsuits", "christmas-day-outfits-for-summer", "halter-maxi-dresses", "summer-wedding-guest-dresses"],
    reviewed: "2026-12-03",
    match: (p) => p.category === "Sets",
  },
  {
    slug: "corset-dresses",
    eyebrow: "SILHOUETTE GUIDE",
    title: "Corset Dresses",
    metaTitle: "Corset Dresses for Parties, Weddings & Evenings",
    description: "Corset-bodice dresses and corset tops for parties, weddings and evenings — how to choose the fit, length and fabric for a structured silhouette.",
    markets: ["US", "UK", "CA", "AU", "NZ"],
    answer: "A corset dress uses a structured, boned bodice to define the waist, so the fit at the bust and waist matters more than the size label. Choose by your waist and bust measurements, pick a midi or maxi skirt for weddings and a mini for parties, and look for a lining and a zip or lace-up back that lets you adjust the fit.",
    tips: [
      { heading: "Fit the bodice", body: "Match the bodice to your bust and waist measurements; the skirt usually has more room." },
      { heading: "Length by occasion", body: "Midi and maxi corset dresses suit weddings and formal dinners; minis belong at parties." },
      { heading: "Comfort", body: "Lined bodices with flexible boning are more comfortable for a long event." },
    ],
    faqs: [
      { q: "Can you wear a corset dress to a wedding?", a: "Yes — a corset midi or maxi in satin, lace or a print works for evening and cocktail weddings." },
      { q: "Should a corset dress be tight?", a: "Snug at the waist and bust without restricting breathing. If you are between sizes, follow the measurements for the bodice." },
    ],
    related: ["christmas-party-dresses", "satin-slip-dresses", "black-tie-wedding-guest-gowns", "new-years-eve-sequin-dresses"],
    reviewed: "2026-12-03",
    match: (p) => (isDress(p) || p.category === "Tops") && said(p, /corset|bustier|boned/),
  },
  {
    slug: "dumpling-bags",
    eyebrow: "BAG GUIDE",
    title: "Dumpling Bags",
    metaTitle: "Dumpling Bags: Soft Gathered Shoulder Bags",
    description: "Soft, gathered dumpling bags in large and small sizes — the slouchy shoulder bag trend explained, with tips on size, colour and how to wear it.",
    markets: ["US", "UK", "CA", "AU", "NZ"],
    answer: "A dumpling bag is a soft, rounded shoulder bag gathered into a short handle, so it looks pleated like a dumpling. Choose the large size as an everyday bag that fits a phone, wallet and small essentials, the small size for evenings, and a neutral such as black or latte if you want it to work with everything.",
    tips: [
      { heading: "Large or small", body: "Large works as a daily shoulder bag; small is an evening and occasion bag." },
      { heading: "Colour", body: "Black and latte go with everything; burgundy adds a seasonal accent." },
      { heading: "How to wear it", body: "Tuck it under the arm on its short strap with tailoring or a dress; it softens structured outfits." },
    ],
    faqs: [
      { q: "What is a dumpling bag?", a: "A soft, slouchy bag with gathered sides and a short shoulder handle, named for its pleated, rounded shape." },
      { q: "Is a dumpling bag practical?", a: "The large size holds daily essentials and is lightweight; the small size is best for evenings." },
    ],
    related: ["bucket-bags", "slingback-heels-for-weddings", "christmas-party-dresses", "matching-sets-for-holidays"],
    reviewed: "2026-12-03",
    match: (p) => p.category === "Bags" && said(p, /dumpling/),
  },
  {
    slug: "bucket-bags",
    eyebrow: "BAG GUIDE",
    title: "Bucket Bags with Chain and Drawstring Straps",
    metaTitle: "Women’s Bucket Bags: Suede, Chain & Drawstring",
    description: "Women’s bucket bags in faux suede and leather-look finishes with drawstring closures and chain or shoulder straps — sizes, colours and how to wear them.",
    markets: ["US", "UK", "CA", "AU", "NZ"],
    answer: "A bucket bag has a round base and a drawstring or gathered top, so it holds more than its size suggests and slouches softly when worn. Faux-suede bucket bags with chain straps dress up for evenings; plain shoulder-strap versions work every day. Choose the small size for evenings and the larger size for a phone, wallet, keys and sunglasses.",
    tips: [
      { heading: "Material", body: "Faux suede looks soft and seasonal; smooth finishes are easier to wipe clean." },
      { heading: "Strap", body: "A chain strap reads evening; a fabric or leather-look strap is more casual." },
      { heading: "Capacity", body: "Bucket shapes hold more than structured bags of the same size — check the dimensions on the product page." },
    ],
    faqs: [
      { q: "Are bucket bags practical for every day?", a: "Yes — the open, round shape makes items easy to reach, and the drawstring keeps them secure." },
      { q: "How do you clean a faux-suede bag?", a: "Brush gently with a soft brush and spot-clean with a barely damp cloth; avoid soaking." },
    ],
    related: ["dumpling-bags", "slingback-heels-for-weddings", "velvet-midi-dresses", "matching-sets-for-holidays"],
    reviewed: "2026-12-03",
    match: (p) => p.category === "Bags" && said(p, /bucket/),
  },
  {
    slug: "slingback-heels-for-weddings",
    eyebrow: "SHOE GUIDE",
    title: "Slingback Heels for Weddings and Events",
    metaTitle: "Slingback Heels for Weddings & Events",
    description: "Slingback heels and pumps in several heel heights for weddings, parties and the office — how to choose a comfortable height and toe shape.",
    markets: ["US", "UK", "CA", "AU", "NZ"],
    answer: "A slingback heel is the most versatile occasion shoe: the open back keeps it lighter than a pump while the closed toe stays formal enough for weddings and work. Choose a lower heel (around 4–6 cm) for long days and outdoor venues, a higher one for evening, and use the EU size listed with the shoe size guide to convert from US, UK or AU sizes.",
    tips: [
      { heading: "Heel height for the day", body: "Many styles come in more than one heel height — choose the lower option for ceremonies on grass or long receptions." },
      { heading: "Toe shape", body: "Pointed toes lengthen the leg; rounder toes are more comfortable for wide feet." },
      { heading: "Sizing", body: "Shoes are listed in EU sizes; the shoe size guide converts US, UK and AU sizes." },
    ],
    faqs: [
      { q: "Are slingbacks appropriate for a wedding?", a: "Yes — a closed-toe slingback in satin, leather-look or a metallic finish suits most wedding dress codes." },
      { q: "How do I keep slingbacks from slipping?", a: "Choose the correct EU size, and look for an elasticated or buckled strap you can adjust." },
    ],
    related: ["winter-wedding-guest-dresses", "summer-wedding-guest-dresses", "dumpling-bags", "bucket-bags"],
    reviewed: "2026-12-03",
    match: (p) => p.category === "Shoes" && said(p, /slingback|sling-back/),
  },
];

export const findGuide = (slug: string) => guides.find((guide) => guide.slug === slug);
