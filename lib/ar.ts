const AR: Record<string, string> = {
  "Wrong code": "الكود غلط", "Too many attempts. Wait 15 minutes.": "جرّبت كتير. استنى ربع ساعة.",
  "Moderator": "المشرف", "Moderator code": "كود المشرف", "Sign in": "ادخل", "Dashboard": "أوضة التحكم",
  "Add at least 4 people.": "ضيف ٤ أشخاص على الأقل.", "Not everyone can be matched. Check blocks for:": "مش كله هينفع يتوزع. راجع الحظر بتاع:", "✓ Everyone can be matched": "✓ كله تمام وهيتوزع",
  "Draws are OPEN (tap to close)": "السحب مفتوح (دوس عشان تقفله)", "Draws are CLOSED (tap to open)": "السحب مقفول (دوس عشان تفتحه)",
  "Party": "الحفلة", "not set": "لسه متحددش", "Cairo": "القاهرة", "Save party time": "احفظ ميعاد الحفلة", "Party in": "فاضل على الحفلة",
  "Participants": "الصحاب المشتركين", "New name": "اسم جديد", "Add": "ضيف", "Send on WhatsApp": "ابعت على الواتساب", "Close": "اقفل",
  "Code message": "رسالة الكود", "New code": "كود جديد", "Rename": "غيّر الاسم", "Reset draw": "الغي السحب", "Remove": "امسح", "Blocked (both ways):": "محظور (في الاتجاهين):",
  "Replace the code? The old one stops working.": "نغير الكود؟ القديم مش هيشتغل.", "Erase this person's draw and gift record?": "نمسح سحب الشخص ده وهديته؟",
  "Remove this person and every draw they are part of?": "نمسح الشخص ده وكل سحب هو فيه؟",
  "Active now": "أونلاين دلوقتي", "Gives to (set by hand)": "يهدي إلى (تعيين يدوي)", "Choose a name": "اختار اسم", "Set this recipient? Any gift photo of this person is erased.": "نخليه يجيب للشخص ده؟ صورة هديته هتتمسح.",
  "Submitted": "سلّم", "Not submitted": "لسه مسلمش", "Drew, not submitted": "سحب ولسه مسلمش", "Logged in": "دخل", "Never logged in": "لسه مدخلش",
  "History": "اللي حصل", "Drawn": "سحبوا", "Export to Excel": "طلّعها إكسل", "Download Excel": "نزّل الملف", "Who gives to whom": "مين هيجيب لمين", "gives to": "هيجيب لـ",
  "Reset photo": "امسح الصورة", "Cancel old link": "الغي اللينك القديم", "Delete this photo and reopen submission?": "نمسح الصورة ونفتح التسليم تاني؟", "Old links stop working. Continue?": "اللينكات القديمة مش هتشتغل. نكمل؟",
  "Stage": "المرحلة", "Sender": "المرسل", "Recipient": "المستلم", "Photo link": "رابط الصورة", "Draw date": "تاريخ السحب", "Submit date": "تاريخ التسليم",
};
export type Tr = (s: string) => string;
export const tr = (lang: string): Tr => (s) => (lang === "ar" ? AR[s] ?? s : s);
