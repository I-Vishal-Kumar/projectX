# Type System Documentation

## Overview

This package uses a unified type system that separates:
- **Database Models** (`IUser`, `ISubmission`, etc.) - Mongoose Document types with MongoDB-specific fields
- **Client Types** (`ClientUser`, `ClientSubmission`, etc.) - Clean, serializable types for UI
- **Enums** (`UserRole`, `SubmissionStatus`, etc.) - Const enums that can be used everywhere

## Usage

### In Server Code

```typescript
import { User, IUser } from '@workspace/server' // Database model
import { ClientUser, UserRole } from '@workspace/server' // Client types & enums
import { toClientUser } from '@workspace/server' // Converter

// Use enum constants
const role = UserRole.DEVELOPER

// Convert Mongoose document to client type
const user = await User.findById(id)
const clientUser = toClientUser(user)
```

### In UI Code

```typescript
import { ClientUser, UserRole, SubmissionStatus } from '@workspace/server'

// Use client types (no Mongoose Document)
const user: ClientUser = {
  id: '123',
  email: 'user@example.com',
  role: UserRole.DEVELOPER, // Use enum constant
}

// Use enums for type safety
if (submission.status === SubmissionStatus.PENDING) {
  // ...
}
```

## Available Enums

- `UserRole` - User roles (DEVELOPER, EMPLOYER)
- `SubmissionStatus` - Submission statuses (PENDING, IN_REVIEW, REVIEWED, ARCHIVED)
- `ReviewStatus` - Review statuses (DRAFT, SUBMITTED, ACCEPTED, REJECTED)
- `PointTransactionType` - Point transaction types (REVIEW, SUBMISSION, ACCEPTANCE, UPVOTE)
- `NotificationType` - Notification types (REVIEW, SUBMISSION, POINTS, LEADERBOARD)

## Available Client Types

- `ClientUser` - User without Mongoose Document
- `ClientSubmission` - Submission without Mongoose Document
- `ClientReview` - Review without Mongoose Document
- `ClientPoints` - Points without Mongoose Document
- `ClientPointTransaction` - Point transaction without Mongoose Document
- `ClientNotification` - Notification without Mongoose Document
- `PaginatedResponse<T>` - Paginated response wrapper

## Converters

All converters are in `utils/converters.ts`:
- `toClientUser()` - Convert IUser to ClientUser
- `toClientSubmission()` - Convert ISubmission to ClientSubmission
- `toClientReview()` - Convert IReview to ClientReview
- `toClientPoints()` - Convert IPoints to ClientPoints
- `toClientPointTransaction()` - Convert IPointTransaction to ClientPointTransaction
- `toClientNotification()` - Convert INotification to ClientNotification

## Benefits

1. **Type Safety** - Enums prevent typos and ensure consistency
2. **Reusability** - Same types used in server and client
3. **Clean Separation** - Database models stay on server, client types are serializable
4. **No Mongoose Leakage** - UI never sees Mongoose Document types
5. **Single Source of Truth** - Enums defined once, used everywhere

