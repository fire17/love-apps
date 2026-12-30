# Love Checkout

Try free shipping on a live cart. Roll the rule back and keep the five items you added.

[Open the demo](https://akeyo.io/love-apps/play/love-checkout/) · [Love Apps](https://github.com/fire17/love-apps) · [Love language and SDK](https://github.com/fire17/Love/tree/love/love)

## Try it

Run six checks, preview free shipping, approve locally and apply it. Increase quantity to five. Roll back and verify that the total is $105 for five items.

The browser is an offline replay. No payment, user authentication or production deployment occurs.

For offline use, open [docs/index.html](docs/index.html) in a current browser. The HTML includes the web runtime.

For the native edition, run `lovec build --dev checkout.main -o ./checkout`. On Apple silicon with Node 24+ run `./Temporary.command` for a disposable session. The optional Start.command persists the cart in .checkout-data. The separate [Love Load](https://github.com/fire17/love-apps/tree/main/projects/love-load) project covers recovery.

[פתחו את הקופה בדפדפן](index.html) כדי לנסות את הכללים ללא שמירה. במחשב Mac עם Apple silicon ועם Node.js הכולל את `node:sqlite` אפשר להפעיל את [Start.command](Start.command) ולשמור את העגלה בין הפעלות. הגרסה שנבדקה היא Node.js 26.5.0. השאירו את חלון השרת פתוח וסיימו את ההרצה ב־Control‑C.

להתחלה בעגלה חדשה בלי להשפיע על הסל השמור, הפעילו את [Temporary.command](Temporary.command). כך אפשר לנסות את התרגיל הבא גם אחרי שחזור סל קיים.

1. התחילו בעגלה עם שלושה פריטים ב־20 דולר ליחידה. הסכום כולל משלוח הוא 65 דולר.
2. בחרו **Run 6 checks** ואז **Preview in beta**. בבטא המשלוח בחינם והסכום הוא 60 דולר.
3. כתבו שם מקומי ובחרו **Approve locally** ואז **Apply to checkout**. הגדילו את הכמות לחמישה פריטים. הסכום משתנה ל־100 דולר.
4. בחרו **Roll back rule**. כל חמשת הפריטים נשארים בעגלה, והסכום חוזר ל־105 דולר.
5. נסו **Broken boundary** כדי לראות תקלה בסף של 50 דולר. **Simulation only** עוברת את המבחנים אך נחסמת לפני הפעלה.

לחיצה על תחנה מציגה את הנתיב ואת קוד המימוש. בחרו **Source** להצגת שמונה קובצי המקור המקוריים של הגרסה. ענף Love כולל את הוראות הבנייה, מנוע XO, הקופה ובדיקות ההפצה. המהדר המוכן נמצא בערכת הפיתוח.

## שמירה ושחזור

פתחו שוב את **Start.command** אחרי סגירה או קריסת שרת. עברו ללשונית החדשה. ההודעה **Saved cart restored** מציגה כמה בקשות שוחזרו. ודאו שהמחיר והכלל מתאימים לפני המשך העבודה. אם תשובה אבדה כשהשרת עדיין פעיל, הדפדפן מנסה פעם נוספת עם אותו מזהה. פעולה שכבר נשמרה מחזירה את הקבלה המקורית.

נתוני העגלה ותוויות המאשרים נשמרים ללא הצפנה בקובץ `.checkout-data/checkout.sqlite` לצד קובץ ההפעלה. הימנעו מהזנת פרטים רגישים ומשיתוף תיקיית הנתונים. שרת אחד בכל רגע רשאי להפעיל את הסל השמור. אם השרת מזהה שינוי ביומן או בגרסת קובץ ההרצה הוא עוצר את הפתיחה. אפשר להמשיך בנפרד עם **Temporary.command** תוך שמירה על הנתונים המקוריים.

## מגבלות

הגרסה העצמאית מריצה שוב עד 512 פקודות בתבנית WebAssembly. רענון מאפס את השחזור. בהפעלה של **Temporary.command** סגירת השרת מסיימת את הסל הזמני. בשני מצבי השרת כל החלונות באותה כתובת חולקים עגלה אחת. בסל השמור זמן האתחול ונפח היומן גדלים עם מספר הפעולות. שם המאשר הוא תווית מקומית. בדוגמה אין סליקת תשלומים, אימות זהות או הפצה למערכת חיצונית.

כל עשר ההשוואות כוללות זמן עלייה וקלט ופלט מקומיים. בקובצי WebAssembly התקבלו בתים זהים. אין הוכחה ליתרון מהירות או לתאימות מלאה בין פלטפורמות. בדיקת ההמתנה מודדת תהליך יחיד במחשב זה.

## בדיקה משותפת והתאוששות

בהפעלה המקומית דרך Start.command בחרו **Open review tab** לאחר פתיחת הבטא. בלשונית השנייה אפשר לבדוק את ההצעה ולאשר אותה. בלשונית המקורית בחרו **Refresh cart** כדי לראות את שם הבודק ואת הסכום המעודכן לפני החלת הכלל. כל מי שנמצא בהפעלה המקומית רשאי לאשר. השם משמש כתווית בלבד. אם המצב השתנה מאז פתיחת לשונית, הבקשה נעצרת ומוצגים הנתונים החדשים.

אם תהליך Love נעצר בזמן שהשרת המקומי ממשיך לפעול, השרת משחזר את הסל ואת הכללים ומוודא שהתשובות זהות. בדיקת העומס והשחזור כוללת גם שתי קריסות יזומות של השרת עצמו משני צדי השמירה. כך נראה הסל ששוחזר. לא נבדקו הפסקת חשמל, תקלה בכונן או שחזור מגיבוי.

## For agents

Start with the example above. Read the relevant source and tests before changing anything. Use a scratch directory for generated outputs and report the revision, platform and observed result. Ask before accessing personal data, using paid services or enabling persistent integrations.
