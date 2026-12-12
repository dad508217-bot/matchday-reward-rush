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
  "Copy Link": "ሊንክ ቅዳ", "Featured Games": "ተመራጭ ጨዋታዎች", "Big Matches Today": "የዛሬ ትልልቅ ጨዋታዎች", "PLAY NOW": "አሁን ተጫወት", "JOIN NOW": "አሁን ተቀላቀል",
};

export function useT() {
  const lang = useApp((s) => s.lang);
  return (s: string) => (lang === "am" ? (AM[s] ?? s) : s);
}
