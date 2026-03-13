# 🎨 UI Planning Document - Project X

This document outlines all UI pages, components, and modals needed for the Project X platform based on backend requirements and user flows.

---

## 📄 Table of Contents
1. [Home Page](#home-page)
2. [Authentication Pages](#authentication-pages)
3. [Dashboard](#dashboard)
4. [Submissions Pages](#submissions-pages)
5. [Review Pages](#review-pages)
6. [Profile Pages](#profile-pages)
7. [Leaderboard Page](#leaderboard-page)
8. [Settings Page](#settings-page)
9. [Review Queue/Marketplace](#review-queuemarketplace)
10. [Employer Dashboard](#employer-dashboard)

---

## 🏠 Home Page

### Purpose
Landing page for both authenticated and unauthenticated users. Showcases platform value, featured content, and quick access to key features.

### Components Needed
- **Hero Section**
  - Platform tagline and value proposition
  - Call-to-action buttons (Get Started, View Reviews)
  - Platform statistics (total reviews, active users, code improved)
  
- **Featured Reviews Section**
  - Carousel/cards showing top-rated recent reviews
  - Before/after code snippets preview
  - Reviewer and author badges
  
- **How It Works Section**
  - Step-by-step process visualization
  - Icons and brief descriptions
  
- **Leaderboard Preview**
  - Top 3 users from current week
  - Categories: Top Reviewers, Most Improved, Most Active
  
- **Testimonials/Stats**
  - User testimonials
  - Platform metrics (reviews completed, points awarded, etc.)
  
- **Navigation Bar**
  - Logo
  - Links: Home, Browse Reviews, Leaderboard, About
  - Auth buttons: Login, Sign Up (if not authenticated)
  - User menu (if authenticated): Dashboard, Profile, Settings, Logout

### Modals
- **Quick Stats Modal** (high-level)
  - Platform-wide statistics
  - User engagement metrics
  - Growth charts

- **Featured Review Detail Modal** (high-level)
  - Full review details
  - Code diff viewer
  - Reviewer profile preview

---

## 🔐 Authentication Pages

### Login Page

#### Components Needed
- **Login Form**
  - Email/Username input
  - Password input
  - Remember me checkbox
  - Forgot password link
  - OAuth buttons (GitHub, Google)
  - Sign up link
  
- **Branding Section**
  - Logo
  - Platform tagline

#### Modals
- **Forgot Password Modal** (high-level)
  - Email input
  - Reset password request submission

- **OAuth Error Modal** (high-level)
  - Error message display
  - Retry option

---

### Register Page

#### Components Needed
- **Registration Form**
  - Username input
  - Email input
  - Password input (with strength indicator)
  - Confirm password input
  - Terms of service checkbox
  - OAuth sign-up options (GitHub, Google)
  - Login link
  
- **Branding Section**
  - Logo
  - Platform tagline

#### Modals
- **Email Verification Modal** (high-level)
  - Verification message
  - Resend email option

- **Terms of Service Modal** (high-level)
  - Full terms display
  - Accept/Decline buttons

---

### Forgot Password Page

#### Components Needed
- **Password Reset Form**
  - Email input
  - Submit button
  - Back to login link

#### Modals
- **Reset Link Sent Modal** (high-level)
  - Confirmation message
  - Email instructions

---

## 📊 Dashboard

### Purpose
User's personal hub showing their activity, stats, and quick actions.

### Components Needed
- **Stats Overview Cards**
  - Total points earned
  - Reviews submitted
  - Reviews completed
  - Current rank
  - Weekly progress
  
- **Recent Activity Feed**
  - Recent submissions
  - Recent reviews received
  - Recent reviews given
  - Notifications preview
  
- **Quick Actions**
  - Submit new code button
  - Browse review queue button
  - View pending reviews button
  
- **Performance Charts**
  - Points over time graph
  - Review quality trends
  - Activity heatmap
  
- **Pending Reviews Section**
  - Reviews awaiting your response
  - Reviews you need to complete
  
- **Achievements/Badges Section**
  - Earned badges display
  - Progress to next badge

### Modals
- **Submission Quick Create Modal** (high-level)
  - Quick code paste
  - Language selection
  - Description input
  - Submit button

- **Activity Detail Modal** (high-level)
  - Full activity details
  - Related submissions/reviews

- **Achievement Detail Modal** (high-level)
  - Badge description
  - Progress tracking
  - Unlock requirements

---

## 📝 Submissions Pages

### Submissions List Page

#### Components Needed
- **Filter/Search Bar**
  - Search by title, language, author
  - Filter by status (open, in-review, completed)
  - Filter by language
  - Sort options (newest, most reviewed, highest rated)
  
- **Submission Cards Grid/List**
  - Submission title
  - Author info with avatar
  - Language tags
  - Status badge
  - Review count
  - Points earned
  - Time posted
  - Preview snippet
  
- **Pagination**
  - Page navigation
  - Items per page selector

#### Modals
- **Filter Options Modal** (high-level)
  - Advanced filter options
  - Save filter presets

- **Submission Preview Modal** (high-level)
  - Quick preview without navigation
  - Code snippet preview
  - Basic stats

---

### New Submission Page

#### Components Needed
- **Submission Form**
  - Title input
  - Description/context textarea
  - Code input (with syntax highlighting)
  - Language selector
  - File upload option (for larger codebases)
  - GitHub repo link input (optional)
  - Tags input
  - Privacy settings (public, invite-only)
  - Reviewer preferences (anyone, specific skills)
  
- **Code Preview Panel**
  - Live preview of formatted code
  - Syntax highlighting preview
  
- **Submission Guidelines**
  - Best practices
  - What makes a good submission
  - Tips for getting quality reviews

#### Modals
- **GitHub Repo Selector Modal** (high-level)
  - Connect GitHub account
  - Browse repositories
  - Select repo and file
  - Import code

- **Invite Reviewers Modal** (high-level)
  - Search users
  - Select specific reviewers
  - Send invitations

- **Save Draft Modal** (high-level)
  - Confirm draft save
  - Draft management

- **Submission Confirmation Modal** (high-level)
  - Success message
  - Next steps
  - Share options

---

### Submission Detail Page

#### Components Needed
- **Submission Header**
  - Title
  - Author info with profile link
  - Status badge
  - Timestamp
  - Language tags
  - Points earned display
  
- **Code Viewer**
  - Syntax-highlighted code
  - Line numbers
  - Copy code button
  - Download option
  - Full-screen toggle
  
- **Description Section**
  - Context/description
  - Tags
  
- **Reviews Section**
  - List of all reviews
  - Review cards with:
    - Reviewer info
    - Review rating
    - Review summary
    - Accepted/rejected status
    - Timestamp
  - Sort/filter reviews
  
- **Review Form** (if user is reviewer)
  - Code comments (line-by-line)
  - Overall feedback textarea
  - Rating input
  - Suggestions section
  - Submit review button
  
- **Action Buttons**
  - Edit submission (if owner)
  - Delete submission (if owner)
  - Request review button
  - Share submission

#### Modals
- **Code Diff Viewer Modal** (high-level)
  - Before/after comparison
  - Side-by-side or unified view
  - Highlight changes
  - Accept/reject changes

- **Review Detail Modal** (high-level)
  - Full review content
  - Reviewer profile
  - Code suggestions
  - Accept/Reject review actions

- **Edit Submission Modal** (high-level)
  - Edit form
  - Update submission

- **Delete Confirmation Modal** (high-level)
  - Confirm deletion
  - Warning about data loss

- **Share Submission Modal** (high-level)
  - Share link generation
  - Social media share buttons
  - Embed code

---

## 🔍 Review Pages

### Review Queue/Marketplace Page

#### Components Needed
- **Queue Header**
  - Total available reviews
  - Average wait time
  - Filter active count
  
- **Filter/Search Panel**
  - Language filter
  - Difficulty level filter
  - Time estimate filter
  - Skills required filter
  - Sort by (newest, oldest, most points)
  
- **Review Request Cards**
  - Submission title
  - Language tags
  - Code snippet preview
  - Points reward
  - Estimated review time
  - Skills required badges
  - Time in queue
  - Author info
  - "Start Review" button
  
- **My Active Reviews Section**
  - Reviews in progress
  - Continue review button
  - Time remaining

#### Modals
- **Review Preview Modal** (high-level)
  - Full submission preview
  - Code viewer
  - Author profile
  - Accept review confirmation

- **Review Start Confirmation Modal** (high-level)
  - Review guidelines
  - Time commitment estimate
  - Confirm start

---

### Review Detail/Editor Page

#### Components Needed
- **Review Header**
  - Submission title
  - Author info
  - Review status
  - Time spent tracking
  
- **Code Viewer with Comments**
  - Line-by-line code display
  - Add comment button per line
  - Existing comments display
  - Inline comment editor
  
- **Review Form Sections**
  - **Overall Feedback**
    - Rating selector (1-5 stars)
    - General feedback textarea
    - Strengths checklist
    - Areas for improvement checklist
    
  - **Code Quality Assessment**
    - Readability rating
    - Performance rating
    - Best practices rating
    - Security rating
    
  - **Suggestions Section**
    - Add suggestion button
    - Suggestion list with:
      - Code snippet
      - Explanation
      - Priority level
      - Line reference
  
- **Review Actions**
  - Save draft button
  - Submit review button
  - Cancel review button

#### Modals
- **Add Comment Modal** (high-level)
  - Line selection
  - Comment text input
  - Suggestion code input
  - Priority selection

- **Save Draft Confirmation Modal** (high-level)
  - Draft saved confirmation
  - Resume later option

- **Submit Review Confirmation Modal** (high-level)
  - Review summary
  - Points to be awarded
  - Confirm submission

- **Cancel Review Modal** (high-level)
  - Warning about losing progress
  - Confirm cancellation

---

### Review Response Page (For Submission Authors)

#### Components Needed
- **Review Display**
  - Reviewer profile card
  - Overall rating
  - Review summary
  - Timestamp
  
- **Code Comments Section**
  - Line-by-line comments
  - Expandable comment threads
  - Code suggestions with diff view
  
- **Action Buttons**
  - Accept review button
  - Request clarification button
  - Reject review button (with reason)
  
- **Response Section**
  - Thank you message input
  - Public response/comment
  - Mark as helpful button

#### Modals
- **Accept Review Modal** (high-level)
  - Confirm acceptance
  - Points distribution info
  - Thank you message input

- **Request Clarification Modal** (high-level)
  - Question input
  - Specific comment reference
  - Send request

- **Reject Review Modal** (high-level)
  - Reason selection
  - Additional comments
  - Confirm rejection

---

## 👤 Profile Pages

### Own Profile Page

#### Components Needed
- **Profile Header**
  - Avatar upload
  - Username
  - Bio editor
  - Social links
  - Edit profile button
  
- **Stats Dashboard**
  - Total points
  - Current rank
  - Reviews submitted count
  - Reviews completed count
  - Acceptance rate
  - Average review rating
  
- **Activity Timeline**
  - Recent submissions
  - Recent reviews
  - Achievements earned
  - Points milestones
  
- **Skills Section**
  - Programming languages
  - Expertise levels
  - Skills badges
  
- **Portfolio Section**
  - Featured submissions
  - Best reviews given
  - Code improvements showcase
  
- **Achievements Display**
  - All earned badges
  - Progress to next achievements

#### Modals
- **Edit Profile Modal** (high-level)
  - Avatar upload
  - Bio editor
  - Social links editor
  - Skills editor
  - Save changes

- **Achievement Detail Modal** (high-level)
  - Badge description
  - Unlock date
  - Progress to next level

- **Portfolio Item Modal** (high-level)
  - Full submission/review details
  - Share options

---

### Other User Profile Page

#### Components Needed
- **Profile Header**
  - Avatar
  - Username
  - Bio
  - Social links
  - Follow/Message button (if applicable)
  
- **Public Stats**
  - Total points
  - Current rank
  - Reviews submitted (public count)
  - Reviews completed (public count)
  - Acceptance rate
  - Average review rating
  
- **Public Activity**
  - Public submissions
  - Public reviews
  - Achievements
  
- **Skills Display**
  - Programming languages
  - Expertise levels
  - Skills badges
  
- **Public Portfolio**
  - Featured submissions
  - Best reviews

#### Modals
- **Follow User Modal** (high-level)
  - Confirm follow
  - Notification preferences

- **Message User Modal** (high-level)
  - Message composer
  - Send message

- **Report User Modal** (high-level)
  - Report reason
  - Details input
  - Submit report

---

## 🏆 Leaderboard Page

#### Components Needed
- **Leaderboard Header**
  - Time period selector (weekly, monthly, all-time)
  - Category selector (Top Reviewers, Most Improved, Most Active)
  - Refresh indicator
  
- **Top 3 Podium Display**
  - Large cards for top 3
  - Medals/badges
  - Stats display
  - Profile links
  
- **Full Leaderboard Table**
  - Rank column
  - User info (avatar, username)
  - Points/score
  - Reviews count
  - Change indicator (↑↓)
  - Profile link
  
- **Filter Options**
  - Language filter
  - Time period filter
  - Category filter
  
- **User Position Card** (if user is on leaderboard)
  - Highlighted row
  - Your rank display
  - Points to next rank

#### Modals
- **Leaderboard Category Info Modal** (high-level)
  - Category description
  - Scoring methodology
  - How to improve

- **User Quick View Modal** (high-level)
  - User profile preview
  - Key stats
  - View full profile link

---

## ⚙️ Settings Page

#### Components Needed
- **Account Settings Section**
  - Email change
  - Password change
  - Username change
  - Account deletion
  
- **Profile Settings**
  - Avatar upload
  - Bio editor
  - Social links
  - Public/private profile toggle
  
- **Notification Settings**
  - Email notifications toggle
  - Push notifications toggle
  - Notification types:
    - New review received
    - Review accepted
    - Points earned
    - Achievement unlocked
    - Weekly leaderboard update
  
- **Privacy Settings**
  - Profile visibility
  - Activity visibility
  - Review history visibility
  
- **Preferences**
  - Language preference
  - Theme (light/dark)
  - Code editor theme
  - Default submission settings
  
- **Integrations**
  - GitHub connection
  - Google connection
  - Disconnect options
  
- **Billing** (if applicable)
  - Subscription status
  - Payment method
  - Invoice history

#### Modals
- **Change Email Modal** (high-level)
  - New email input
  - Current password verification
  - Verification email sent confirmation

- **Change Password Modal** (high-level)
  - Current password
  - New password
  - Confirm new password
  - Password strength indicator

- **Delete Account Modal** (high-level)
  - Warning message
  - Data deletion info
  - Password confirmation
  - Final confirmation

- **GitHub Integration Modal** (high-level)
  - Connect GitHub account
  - Permission scopes
  - Repository access settings

- **Notification Preferences Modal** (high-level)
  - Granular notification toggles
  - Save preferences

---

## 🔄 Review Queue/Marketplace

### Components Needed
- **Queue Statistics Banner**
  - Total pending reviews
  - Average wait time
  - Your position in queue (if you have submissions)
  
- **Filter Panel**
  - Language filters
  - Difficulty level
  - Estimated time
  - Skills required
  - Points range
  
- **Review Request Grid**
  - Submission cards
  - Quick preview
  - Points reward
  - Time estimate
  - Skills badges
  - "Claim Review" button
  
- **My Queue Section**
  - Submissions waiting for review
  - Time in queue
  - Invited reviewers status

#### Modals
- **Claim Review Modal** (high-level)
  - Review guidelines
  - Time commitment
  - Confirm claim

- **Invite Reviewers Modal** (high-level)
  - User search
  - Select reviewers
  - Send invitations
  - Custom message

---

## 💼 Employer Dashboard

### Purpose
Paid feature for employers to access verified developer performance data.

#### Components Needed
- **Dashboard Overview**
  - Subscription status
  - Search quota remaining
  - Recent searches
  
- **Developer Search**
  - Advanced search filters:
    - Skills/languages
    - Points range
    - Review quality rating
    - Activity level
    - Location (if available)
  - Search results table
  - Developer cards with key metrics
  
- **Developer Profile View**
  - Anonymized performance data
  - Review quality metrics
  - Consistency scores
  - Problem-solving ability indicators
  - Activity trends
  - Skills assessment
  
- **Export Options**
  - Export candidate list
  - Generate report
  - Save search criteria

#### Modals
- **Subscription Upgrade Modal** (high-level)
  - Pricing plans
  - Feature comparison
  - Upgrade button

- **Developer Detail Modal** (high-level)
  - Full performance profile
  - Metrics breakdown
  - Contact request option

- **Export Report Modal** (high-level)
  - Report format selection
  - Data fields selection
  - Generate report

---

## 🎨 Shared Components (Used Across Multiple Pages)

### Navigation Components
- **Top Navigation Bar**
  - Logo
  - Main navigation links
  - User menu dropdown
  - Notification bell
  - Search bar

- **Sidebar Navigation** (for dashboard)
  - Dashboard links
  - User profile section
  - Quick actions

### UI Components
- **Code Viewer**
  - Syntax highlighting
  - Line numbers
  - Copy button
  - Full-screen mode
  - Theme selector

- **Code Diff Viewer**
  - Side-by-side comparison
  - Unified diff view
  - Change highlighting
  - Accept/reject buttons

- **Review Card**
  - Reviewer info
  - Rating display
  - Summary preview
  - Timestamp
  - Status badge

- **Submission Card**
  - Title
  - Author info
  - Language tags
  - Status badge
  - Review count
  - Points display

- **User Avatar**
  - Profile picture
  - Rank badge overlay
  - Online status indicator

- **Points Display**
  - Current points
  - Points change indicator
  - Points history tooltip

- **Notification Bell**
  - Unread count badge
  - Notification dropdown
  - Mark as read
  - Notification types

- **Loading States**
  - Skeleton loaders
  - Spinner components
  - Progress indicators

- **Empty States**
  - No submissions message
  - No reviews message
  - No results message

---

## 📱 Responsive Considerations

All pages should be responsive with:
- Mobile-first design approach
- Tablet optimizations
- Desktop enhancements
- Touch-friendly interactions
- Collapsible navigation for mobile

---

## 🎯 Priority Implementation Order

### Phase 1 (MVP)
1. Home Page
2. Authentication Pages (Login, Register)
3. Dashboard
4. Submission Pages (List, New, Detail)
5. Review Queue
6. Review Detail/Editor
7. Profile Page (Own)
8. Leaderboard

### Phase 2
1. Review Response Page
2. Settings Page
3. Other User Profile
4. Notifications System
5. Advanced Filters

### Phase 3
1. Employer Dashboard
2. Advanced Analytics
3. Social Features (follow, messaging)
4. Premium Features

---

## 🔗 Navigation Flow

```
Home → Login/Register → Dashboard
  ↓
Dashboard → Submissions → New Submission
  ↓
Dashboard → Review Queue → Review Detail
  ↓
Dashboard → Profile → Settings
  ↓
Dashboard → Leaderboard
  ↓
Any Page → User Profile → View Profile
```

---

## 📝 Notes

- All modals should have proper accessibility (keyboard navigation, focus management, ARIA labels)
- All forms should have validation and error handling
- Loading states should be shown for all async operations
- Error boundaries should be implemented for graceful error handling
- Toast notifications for user feedback (success, error, info)
- Confirmation dialogs for destructive actions
- Draft saving for long forms (submissions, reviews)
