> **Status: Deprecated. Do not follow this document.**
> Its titles, its addresses for each language and its structured data are not what the code uses.
> It is kept for its history. Current rules: `docs/operations/SEO-STANDARD.md`.

# Page Metadata Table

Based on the audit of the mylifeOS project, here is the complete table of all pages with their final SEO titles and descriptions:

| Route | Title (50-60 chars) | Description (140-160 chars) | Type |
| :--- | :--- | :--- | :--- |
| `/` | Welcome to mylifeOS - Personal Life Management | Welcome to mylifeOS - a personal life management system to organize your daily activities, finances, and personal growth | Static |
| `/dashboard` | Dashboard - mylifeOS | Your personal dashboard for managing daily activities, finances, and goals | Dynamic (protected) |
| `/user` | User Profile - mylifeOS | Manage your user profile and personal information | Dynamic (protected) |
| `/settings` | Settings - mylifeOS | Configure your preferences, security, and account settings | Dynamic (protected) |
| `/daily-life/activities` | Daily Activities - mylifeOS | Track and manage your daily activities in mylifeOS | Dynamic |
| `/daily-life/journal` | Journal - mylifeOS | Reflect on your daily experiences and personal growth | Dynamic |
| `/personal-growth/goals` | Goals - mylifeOS | Set and track your personal growth goals | Dynamic |
| `/personal-growth/habits` | Habits - mylifeOS | Build and maintain positive daily habits | Dynamic |
| `/personal-growth/learning` | Learning - mylifeOS | Track your learning progress and new skills | Dynamic |
| `/music/library` | Music Library - mylifeOS | Browse your music collection and audio files | Dynamic |
| `/music/songs` | Songs - mylifeOS | Manage your personal song library | Dynamic |
| `/music/upload` | Upload Audio - mylifeOS | Upload and share your audio recordings | Dynamic |
| `/music/playlists` | Playlists - mylifeOS | Create and manage your music playlists | Dynamic |
| `/music/versions` | Song Versions - mylifeOS | View different versions of your songs | Dynamic |
| `/music/history` | Listening History - mylifeOS | Review your music listening history | Dynamic |
| `/finance/overview` | Finance Overview - mylifeOS | Get a summary of your financial status and overview | Dynamic |
| `/finance/transactions` | Transactions - mylifeOS | View and manage your financial transactions | Dynamic |
| `/finance/accounts` | Accounts - mylifeOS | Manage your bank and financial accounts | Dynamic |
| `/finance/categories` | Categories - mylifeOS | Organize expenses into categories | Dynamic |
| `/finance/budgets` | Budgets - mylifeOS | Create and manage your budget plans | Dynamic |
| `/finance/savings` | Savings - mylifeOS | Track your savings goals and progress | Dynamic |
| `/finance/debts` | Debts - mylifeOS | Manage and track your outstanding debts | Dynamic |
| `/gallery` | Gallery - mylifeOS | Keep your photos and videos by month | Dynamic |
| `/reports` | Reports - mylifeOS | Generate and view detailed reports and analytics | Dynamic |
| `/login` | Login - mylifeOS | Log in to your mylifeOS account | Auth |
| `/register` | Register - mylifeOS | Create a new mylifeOS account | Auth |

## Locale-Specific Metadata

### English (`en`) Locale
- All titles and descriptions default to English
- Canonical URL: https://example.com
- Alternate: https://example.com/lo for Lao locale

### Lao (`lo`) Locale
- Titles and descriptions translated using locale files
- Canonical URL: https://example.com/lo
- Alternate: https://example.com for English locale

## JSON-LD Structured Data Types by Page

| Page | Structured Data Type | Key Properties |
| :--- | :--- | :--- |
| Homepage | WebSite, Organization | name, description, url, logo |
| Dashboard | WebApplication | name, url, operatingSystem |
| User Profile | Organization | name, url, logo |
| Settings Page | WebPage | title, description, mainContentOf |
| Daily Activities | Article | headline, description, datePublished |
| Journal Entry | Article | headline, description, author |
| Personal Goals | Article | headline, description, target |
| Music Library | MusicRecording or MusicGroup | name, genre, album |
| Finance Overview | FinancialService or Organization | name, url, serviceType |
| Reports Page | WebPage | title, description, mainContentOf |