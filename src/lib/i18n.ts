import { team } from "./data";
import { useApp } from "./store";

const AM: Record<string, string> = {
  Home: "መነሻ", Live: "ቀጥታ", "My Bets": "ውርርዶቼ", Casino: "ካዚኖ", "Menu / Profile": "ምናሌ / መገለጫ", DEPOSIT: "አስገባ", Deposit: "ገንዘብ አስገባ",
  Withdraw: "ገንዘብ አውጣ", Back: "ተመለስ", Football: "እግር ኳስ", Virtuals: "ቨርቹዋል", Aviator: "አቪዬተር", Basketball: "ቅርጫት ኳስ",
  "LIVE MATCHES": "የቀጥታ ጨዋታዎች", "See All": "ሁሉንም እይ", All: "ሁሉም", Today: "ዛሬ", Tomorrow: "ነገ", BETSLIP: "የውርርድ ካርድ",
  "Total Odds": "ጠቅላላ ኦድስ", "Bet Slip": "የውርርድ ካርድ", "PLACE BET": "ውርርድ አስቀምጥ", Stake: "መወራረጃ", "Potential Win": "ሊገኝ የሚችል ድል",
  "Multi-Bet Bonus": "የብዙ ውርርድ ቦነስ", "BET NOW": "አሁን ተወራረድ", "Super Boost": "ሱፐር ቡስት", "Predictions / Tips": "ግምቶች / ምክሮች",
  "Add to Bet Slip": "ወደ ካርድ ጨምር", Wallet: "ቦርሳ", "Promo Code": "የፕሮሞ ኮድ", "Invite Friends": "ጓደኞችን ጋብዝ", "Daily Missions": "የዕለት ተልዕኮዎች",
  "Rewards": "ሽልማቶች", "Super Jackpot": "ሱፐር ጃክፖት", "Become an Agent": "ወኪል ይሁኑ", "Live Support": "የቀጥታ ድጋፍ", "How to Play & Bet": "እንዴት መጫወት እንደሚቻል",
  Settings: "ቅንብሮች", "Terms & Conditions": "ውሎች እና ሁኔታዎች", "Privacy Policy": "የግላዊነት ፖሊሲ", FAQ: "ተደጋጋሚ ጥያቄዎች", "Responsible Gaming": "ኃላፊነት ያለው ጨዋታ",
  "Customer Support": "የደንበኞች ድጋፍ", "Login / Register": "ግባ / ተመዝገብ", "Log out": "ውጣ", "Transaction History": "የግብይት ታሪክ", Leaderboard: "የመሪዎች ሰሌዳ",
  "Check Ticket": "ቲኬት ፈትሽ", "CASH OUT": "ገንዘብ አውጣ", "Share Win": "ድልህን አጋራ", Open: "ክፍት", Won: "አሸንፏል", Lost: "ተሸንፏል", "Cashed Out": "ወጥቷል",
  Lobby: "ሎቢ", Slots: "ስሎትስ", "Favourites ⭐": "ተወዳጆች ⭐", "Bet Builder": "ቤት ቢልደር", Search: "ፈልግ", Notifications: "ማሳወቂያዎች",
  "Live Scores": "የቀጥታ ውጤቶች", Tables: "ሰንጠረዦች", Matches: "ጨዋታዎች", "Quick Bet": "ፈጣን ውርርድ", "Send Money": "ገንዘብ ላክ", History: "ታሪክ",
  "Daily Free Wheel": "የዕለት ነፃ መንኮራኩር", SPIN: "አሽከርክር", Claim: "ውሰድ", Claimed: "ተወስዷል", "Free Bet": "ነፃ ውርርድ", Balance: "ቀሪ ሒሳብ",
  "Booking Code": "የቡኪንግ ኮድ", Load: "ጫን", "Generate Booking Code": "የቡኪንግ ኮድ ፍጠር", Language: "ቋንቋ", "Odds Format": "የኦድስ አቀራረብ",
  "Daily Stake Limit": "የዕለት የውርርድ ገደብ", "Change PIN": "ፒን ቀይር", Save: "አስቀምጥ", "Phone number": "ስልክ ቁጥር", Continue: "ቀጥል", Verify: "አረጋግጥ",
  "No bets yet": "እስካሁን ውርርድ የለም", "Your bet slip is empty": "የውርርድ ካርድዎ ባዶ ነው", "Live Winners": "የቀጥታ አሸናፊዎች", "Hot": "ትኩስ",
  "Next round": "ቀጣይ ዙር", "Place Bet": "ተወራረድ", "Recent Results": "የቅርብ ውጤቶች", Goals: "ጎሎች", Substitutions: "ቅያሬዎች", Cards: "ካርዶች",
  "Weekly Cashback": "ሳምንታዊ ተመላሽ", "Claim Weekly Cashback": "ሳምንታዊ ተመላሽ ውሰድ", "VIP Level": "የቪአይፒ ደረጃ", Send: "ላክ", Redeem: "ተጠቀም",
  Check: "ፈትሽ", "Boosted odds of the day": "የዕለቱ ልዩ ኦዶች", Upcoming: "ቀጣይ ጨዋታዎች", "Change Password": "የይለፍ ቃል ቀይር", Password: "የይለፍ ቃል",
  Phone: "ስልክ", Email: "ኢሜይል", "Email address": "የኢሜይል አድራሻ", "Search country": "አገር ፈልግ", "Help & Telegram": "ተጨማሪ እርዳታ / ቴሌግራም",
  "Join 4.3.3 betting Telegram Group": "ለተጨማሪ እርዳታ 4.3.3 betting ግሩፓችንን ይቀላቀሉ", "Join Official Telegram Channel": "የቴሌግራም ቻናላችንን ይቀላቀሉ",
  "more matches": "ተጨማሪ ጨዋታዎች", "Show less": "አሳንስ", Copy: "ቅዳ", Copied: "ተቀድቷል", "Official receiving accounts": "ይፋዊ የገንዘብ መቀበያ ሒሳቦች",
  "Send your deposit to one of these accounts.": "ገንዘብዎን ከእነዚህ ሒሳቦች ወደ አንዱ ይላኩ።", Payout: "ክፍያ", Jackpot: "ጃክፖት", Single: "ነጠላ", Multi: "ብዙ",
  "Win only · 1 or 2": "ማሸነፍ ብቻ · 1 ወይም 2", "Added": "ተጨምሯል", "Wrong password for this account": "ለዚህ መለያ የይለፍ ቃሉ የተሳሳተ ነው",
  "Password must be at least 6 characters": "የይለፍ ቃል ቢያንስ 6 ፊደላት መሆን አለበት", "Enter a valid email address": "ትክክለኛ ኢሜይል ያስገቡ",
  "Enter a valid phone number": "ትክክለኛ ስልክ ቁጥር ያስገቡ", "Enter 9 digits starting with 9 or 7": "በ9 ወይም በ7 የሚጀምር 9 አሃዝ ያስገቡ",
  "New here? Your account is created automatically. 18+ only.": "አዲስ ነዎት? መለያዎ በራስ-ሰር ይፈጠራል። ከ18 ዓመት በላይ ብቻ።", "No matches for this filter.": "ለዚህ ማጣሪያ ጨዋታ የለም።",
  "Copy Link": "ሊንክ ቅዳ", "Featured Games": "ተመራጭ ጨዋታዎች", "Big Matches Today": "የዛሬ ትልልቅ ጨዋታዎች", "PLAY NOW": "አሁን ተጫወት", "JOIN NOW": "አሁን ተቀላቀል",
  "Sign in": "ግባ", "Create account": "መለያ ፍጠር", "Please wait…": "እባክዎ ይጠብቁ…", "Account actions": "የመለያ እርምጃዎች", "My Bets History": "የውርርዶቼ ታሪክ",
  "Check your email to confirm your account. Then return here and sign in.": "መለያዎን ለማረጋገጥ ኢሜይልዎን ይፈትሹ። ከዚያ እዚህ ተመልሰው ይግቡ።",
  "Your password is secured by Supabase and is never saved on this device. 18+ only.": "የይለፍ ቃልዎ በSupabase የተጠበቀ ነው እና በዚህ ስልክ ላይ አይቀመጥም። ከ18 ዓመት በላይ ብቻ።",
  "Sign in to see your active and past tickets.": "ንቁ እና ያለፉ ውርርዶችዎን ለማየት ይግቡ።", "Sign in to deposit, withdraw and view your transaction history.": "ገንዘብ ለማስገባት፣ ለማውጣት እና የግብይት ታሪክዎን ለማየት ይግቡ።",
  "Choose payment method": "የክፍያ ዘዴ ይምረጡ", Amount: "መጠን", "Receiving phone or account number": "የሚቀበል ስልክ ወይም የባንክ ቁጥር",
  "Upload Payment Screenshot": "የክፍያ ደረሰኝ (Screenshot) ያስገቡ", "Submit deposit": "የማስገቢያ ጥያቄ ላክ", "Request withdrawal": "የማውጫ ጥያቄ ላክ",
  "Send your deposit to one of these accounts, then upload the payment screenshot below.": "ገንዘብዎን ከነዚህ ሒሳቦች ወደ አንዱ ይላኩ፣ ከዚያ የክፍያ ደረሰኝ ፎቶ በታች ያስገቡ።",
  "Done! Your payment screenshot has been received. Your balance will be credited shortly after review.": "ተጠናቋል! የክፍያ ደረሰኝዎ ደርሶናል። ክፍያው ከጸደቀ በኋላ ሒሳብዎ በቅርቡ ይጨምራል።",
  "Withdrawal request received. It is now awaiting review.": "የማውጫ ጥያቄዎ ደርሶናል፤ አሁን ግምገማን ይጠብቃል።", "Pending review": "ግምገማን ይጠብቃል", "No transactions yet.": "እስካሁን ግብይት የለም።",
  "Copied!": "ተቀድቷል!", "Real football data is unavailable. No simulated matches are shown.": "የእውነተኛ እግር ኳስ መረጃ አልተገኘም፤ የተሰራሱ ጨዋታዎች አይታዩም።", "No real-time odds are available for this market.": "ለዚህ ገበያ የቀጥታ ኦዶች አልተገኙም።",
};

export function useT() {
  const lang = useApp((s) => s.lang);
  return (s: string) => (lang === "am" ? (AM[s] ?? s) : s);
}

const TEAM_AM: Record<string, string> = {
  rma: "ሪያል ማድሪድ", mci: "ማንቸስተር ሲቲ", ars: "አርሰናል", che: "ቼልሲ", liv: "ሊቨርፑል", mun: "ማንቸስተር ዩናይትድ", bar: "ባርሴሎና", atm: "አትሌቲኮ ማድሪድ",
  bay: "ባየርን ሙኒክ", psg: "ፒኤስጂ", int: "ኢንተር", juv: "ጁቬንቱስ", tot: "ቶተንሃም", new: "ኒውካስል", avl: "አስቶን ቪላ", mil: "ኤሲ ሚላን", dor: "ዶርትሙንድ",
  nap: "ናፖሊ", stg: "ቅዱስ ጊዮርጊስ", ecf: "ኢትዮጵያ ቡና", fas: "ፋሲል ከነማ", bdk: "ባህር ዳር ከነማ", hdy: "ሀዲያ ሆሳዕና", sid: "ሲዳማ ቡና",
  lal: "ኤልኤ ሌከርስ", bos: "ቦስተን ሴልቲክስ", gsw: "ጎልደን ስቴት", mia: "ማያሚ ሂት",
};

/** Team names, "to win" labels and kick-off times in the chosen language. */
export function useL() {
  const am = useApp((s) => s.lang) === "am";
  const name = (id: string) => (am ? TEAM_AM[id] : undefined) ?? team(id).name;
  return {
    name,
    toWin: (id: string) => (am ? `${name(id)} ያሸንፋል` : `${name(id)} to win`),
    ko: (day: string, time: string) => (am ? `${day === "today" ? "ዛሬ" : "ነገ"} ${time}` : `${time} ${day === "today" ? "Today" : "Tomorrow"}`),
  };
}
