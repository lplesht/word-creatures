# התקנה

הריפו ציבורי. שמות, קודים ומפתחות נכנסים **רק** ל-GitHub Secrets (Settings ← Secrets and variables ← Actions), אף פעם לא לקוד ולא לצ'אט.

## 1. GitHub Pages
Settings ← Pages ← Source: **GitHub Actions**. אחרי ה-push הבא האתר יעלה בכתובת
`https://<שם המשתמש>.github.io/word-creatures/`.

עד להגדרת Firebase האפליקציה רצה ב"מצב הדגמה": ההתקדמות נשמרת רק במכשיר. כבר עכשיו אפשר לבדוק באייפון את הכפתור "בדיקת קול".

## 2. פרויקט Firebase חדש
ב-[console.firebase.google.com](https://console.firebase.google.com):
1. Add project (בלי Analytics).
2. Authentication ← Sign-in method ← להפעיל **Email/Password**.
3. Authentication ← Settings ← User actions ← **לבטל** את "Enable create (sign-up)".
4. Firestore Database ← Create database ← production mode, אזור `me-west1`.
5. Firestore ← Rules ← להדביק את התוכן של `firestore.rules` וללחוץ Publish.
6. Project settings ← Your apps ← Web ← להעתיק את `firebaseConfig` לקובץ `src/firebase-config.json` כ-JSON (מפתחות במרכאות כפולות). הערכים האלה ציבוריים, אפשר לשלוח אותם ל-Claude.

## 3. חשבונות
1. Project settings ← Service accounts ← Generate new private key. את תוכן הקובץ שמים ב-Secret בשם `FIREBASE_ADMIN_KEY`.
2. Secret בשם `FAMILY_USERS`, קוד של 4 ספרות לכל ילדה, וקוד של 6-12 ספרות להורים (במרכאות):

```json
[
  { "name": "<שם פרטי>", "code": "<קוד>", "role": "child" },
  { "name": "<שם פרטי>", "code": "<קוד>", "role": "child" },
  { "code": "<קוד הורים>", "role": "parent" }
]
```

3. Actions ← **Set up family accounts** ← Run workflow.
4. אחרי הצלחה: למחוק את `FIREBASE_ADMIN_KEY` מ-GitHub ואת המפתח עצמו ב-Google Cloud. להחלפת קוד חוזרים על השלבים.

## 4. מייל שבועי
1. ב-Google Cloud Console ← IAM ← Service Accounts: חשבון חדש עם התפקיד **Cloud Datastore Viewer** בלבד (קריאה), ומפתח JSON. ← Secret בשם `FIREBASE_REPORT_KEY`.
2. ב-Google Account להפעיל אימות דו-שלבי וליצור **App password**.
3. Secrets: `GMAIL_USER` (הכתובת השולחת), `GMAIL_APP_PASSWORD`, `REPORT_TO` (הכתובת שתקבל).
4. Actions ← **Weekly report** ← Run workflow לבדיקה. אחר כך הוא רץ לבד במוצאי שבת.

## 5. באייפון
לפתוח את האתר ב-Safari ← שיתוף ← **הוסף למסך הבית** ← להתחבר **מתוך** האפליקציה המותקנת.

לבדוק: קול באנגלית ובעברית (גם כשהמתג על שקט), ושהמשחק נפתח בלי אינטרנט.
