const AR: Record<string, string> = {
  "Moderator": "المشرف", "Moderator code": "كود المشرف", "Sign in": "دخول", "Dashboard": "لوحة التحكم",
  "Add at least 4 people.": "أضف ٤ أشخاص على الأقل.", "Not everyone can be matched. Check blocks for:": "لا يمكن توزيع الجميع. راجع الحظر لـ:", "✓ Everyone can be matched": "✓ يمكن توزيع الجميع",
  "Draws are OPEN (tap to close)": "السحب مفتوح (اضغط للإغلاق)", "Draws are CLOSED (tap to open)": "السحب مغلق (اضغط للفتح)",
  "Party": "الحفلة", "not set": "لم تحدد", "Cairo": "القاهرة", "Save party time": "حفظ موعد الحفلة", "Party in": "باقي على الحفلة",
  "Participants": "المشاركون", "New name": "اسم جديد", "Add": "إضافة", "Send on WhatsApp": "إرسال على واتساب", "Close": "إغلاق",
  "Code message": "رسالة الكود", "New code": "كود جديد", "Rename": "تغيير الاسم", "Reset draw": "إلغاء السحب", "Remove": "حذف", "Blocked (both ways):": "محظور (في الاتجاهين):",
  "Replace the code? The old one stops working.": "تغيير الكود؟ القديم لن يعمل.", "Erase this person's draw and gift record?": "مسح سحب هذا الشخص وهديته؟",
  "Remove this person and every draw they are part of?": "حذف هذا الشخص وكل سحب يشمله؟",
  "Active now": "متصل الآن", "Gives to (set by hand)": "يهدي إلى (تعيين يدوي)", "Choose a name": "اختر اسماً", "Set this recipient? Any gift photo of this person is erased.": "تعيين هذا المستلم؟ ستُمسح صورة هديته.",
  "Submitted": "تم التسليم", "Not submitted": "لم يسلم", "Drew, not submitted": "سحب ولم يسلم", "Logged in": "سجل الدخول", "Never logged in": "لم يدخل بعد",
  "History": "السجل", "Drawn": "تم السحب", "Export to Excel": "تصدير إلى إكسل", "Download Excel": "تنزيل الملف", "Who gives to whom": "من يهدي من", "gives to": "يهدي",
  "Reset photo": "حذف الصورة", "Cancel old link": "إلغاء الرابط القديم", "Delete this photo and reopen submission?": "حذف الصورة وإعادة فتح التسليم؟", "Old links stop working. Continue?": "الروابط القديمة لن تعمل. متابعة؟",
  "Stage": "المرحلة", "Sender": "المرسل", "Recipient": "المستلم", "Photo link": "رابط الصورة", "Draw date": "تاريخ السحب", "Submit date": "تاريخ التسليم",
};
export type Tr = (s: string) => string;
export const tr = (lang: string): Tr => (s) => (lang === "ar" ? AR[s] ?? s : s);
