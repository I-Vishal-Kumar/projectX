# Backend Utilities Documentation

This document provides an overview of all reusable utilities available in the backend codebase. These utilities are located in `packages/server/src/utils/common/` and are designed to promote code reuse, consistency, and maintainability.

## Overview

All utilities are exported from `packages/server/src/utils/common/index.ts` and can be imported from `@workspace/server`:

```typescript
import { ValidationError, validateObjectId, calculatePagination } from '@workspace/server'
```

## Core Utilities (Phase 1A)

### errors.ts
**Purpose**: Custom error classes and error handling utilities

**Key Exports**:
- `AppError` - Base custom error class
- `ValidationError` - Validation errors (400)
- `AuthenticationError` - Authentication errors (401)
- `AuthorizationError` - Authorization errors (403)
- `NotFoundError` - Not found errors (404)
- `ConflictError` - Conflict errors (409)
- `RateLimitError` - Rate limit errors (429)
- `toTRPCError()` - Convert AppError to TRPCError
- `formatErrorResponse()` - Format error for API response

**Usage**:
```typescript
import { NotFoundError, toTRPCError } from '@workspace/server'

throw new NotFoundError('User')
// or
throw toTRPCError(new NotFoundError('User'))
```

---

### validation.ts
**Purpose**: Reusable Zod schemas and validation helpers

**Key Exports**:
- `emailSchema` - Email validation schema
- `passwordSchema` - Password validation (min 8 chars, letter + number)
- `paginationSchema` - Pagination input validation
- `idParamSchema` - ObjectId parameter validation
- `codeSchema` - Code content validation
- `titleSchema` - Title validation (5-200 chars)
- `descriptionSchema` - Description validation (10-5000 chars)
- `reviewFeedbackSchema` - Review feedback validation (50-5000 chars)
- `ratingSchema` - Rating validation (1-5)
- `isPasswordStrong()` - Check password strength
- `isValidEmail()` - Validate email format

**Usage**:
```typescript
import { emailSchema, passwordSchema, paginationSchema } from '@workspace/server'

const email = emailSchema.parse(userInput.email)
const pagination = paginationSchema.parse({ page: 1, limit: 20 })
```

---

### ids.ts
**Purpose**: ObjectId validation and conversion utilities

**Key Exports**:
- `objectIdSchema` - Zod schema for ObjectId validation
- `validateObjectId()` - Validate ObjectId string and throw if invalid
- `toObjectId()` - Safely convert string to ObjectId (returns null if invalid)
- `toObjectIdOrThrow()` - Convert string to ObjectId or throw error
- `areObjectIdsEqual()` - Check if two ObjectIds are equal
- `objectIdToString()` - Convert ObjectId to string safely
- `isValidObjectId()` - Check if value is a valid ObjectId

**Usage**:
```typescript
import { validateObjectId, toObjectId } from '@workspace/server'

const id = validateObjectId(req.params.id, 'User')
const optionalId = toObjectId(req.params.id) // Returns null if invalid
```

---

### pagination.ts
**Purpose**: Pagination calculation and response helpers

**Key Exports**:
- `calculatePagination()` - Calculate pagination values (page, limit, skip, totalPages)
- `validatePaginationInput()` - Validate and normalize pagination input
- `createPaginationResponse()` - Create standardized pagination response
- `getPaginationMetadata()` - Get pagination metadata without data

**Usage**:
```typescript
import { calculatePagination, createPaginationResponse } from '@workspace/server'

const pagination = calculatePagination({ page: 1, limit: 20 }, totalCount)
const response = createPaginationResponse(data, totalCount, pagination)
```

---

### constants.ts
**Purpose**: Shared constants and configuration values

**Key Exports**:
- `PAGINATION` - Default pagination values (DEFAULT_PAGE, DEFAULT_LIMIT, MIN_LIMIT, MAX_LIMIT)
- `RATE_LIMITS` - Rate limit configurations (AUTH, API, FILE_UPLOAD, SEARCH, IP)
- `FILE_LIMITS` - File size and type limits (AVATAR, CODE, ATTACHMENT)
- `EXPIRATION` - Token and session expiration times (ACCESS_TOKEN, REFRESH_TOKEN, etc.)
- `POINTS` - Point values for the points system (SUBMISSION_CREATED, REVIEW_COMPLETED, etc.)
- `ACHIEVEMENT_THRESHOLDS` - Achievement thresholds (REVIEWS, SUBMISSIONS, POINTS, etc.)
- `CODE_LIMITS` - Code validation limits (MIN_LENGTH, MAX_LENGTH, etc.)
- `PROFILE_LIMITS` - User profile limits (BIO_MAX_LENGTH, SKILLS_MAX, etc.)
- `REVIEW_LIMITS` - Review limits (MIN_FEEDBACK_LENGTH, MAX_RATING, etc.)

**Usage**:
```typescript
import { PAGINATION, EXPIRATION, POINTS } from '@workspace/server'

const page = input.page || PAGINATION.DEFAULT_PAGE
const expiresAt = new Date(Date.now() + EXPIRATION.ACCESS_TOKEN)
const points = POINTS.SUBMISSION_CREATED
```

---

### database.ts
**Purpose**: Database operation helpers and query patterns

**Key Exports**:
- `checkOwnership()` - Check if user owns a resource (async)
- `getResourceOwnerId()` - Get resource owner ID
- `paginatedQuery()` - Execute paginated query with populate and sort
- `findOrThrowNotFound()` - Find document or throw NotFoundError
- `exists()` - Check if document exists
- `softDelete()` - Soft delete document (sets deletedAt)
- `restore()` - Restore soft deleted document
- `buildDateRangeQuery()` - Build date range query
- `buildTextSearchQuery()` - Build text search query

**Usage**:
```typescript
import { checkOwnership, paginatedQuery, findOrThrowNotFound } from '@workspace/server'

await checkOwnership(submission, userId, 'Submission')
const result = await paginatedQuery(SubmissionModel, query, pagination, 'authorId')
const user = await findOrThrowNotFound(UserModel, id, 'User')
```

---

### authorization.ts
**Purpose**: Permission checking and ownership validation helpers

**Key Exports**:
- `checkRole()` - Check if user has required role
- `requireRole()` - Require role or throw AuthorizationError
- `isOwner()` - Check if user owns resource (by ID comparison)
- `requireOwnership()` - Require ownership or throw AuthorizationError
- `canModify()` - Check if user can modify resource (owner or admin/moderator)
- `requireModifyPermission()` - Require modify permission or throw
- `getResourceOwnerId()` - Extract owner ID from resource
- `isAdmin()` - Check if user is admin
- `isModeratorOrAdmin()` - Check if user is moderator or admin
- `requireAdmin()` - Require admin role
- `requireModeratorOrAdmin()` - Require moderator or admin role

**Usage**:
```typescript
import { requireRole, canModify, isAdmin } from '@workspace/server'

requireRole(user.role, UserRole.ADMIN)
if (canModify(resource.authorId, userId, user.role)) {
  // Allow modification
}
```

---

### auth.ts
**Purpose**: JWT token generation, password hashing, and session management

**Key Exports**:
- `generateAccessToken()` - Generate JWT access token
- `generateRefreshToken()` - Generate JWT refresh token
- `generateTokenPair()` - Generate access + refresh token pair
- `verifyAccessToken()` - Verify JWT access token
- `verifyRefreshToken()` - Verify JWT refresh token
- `hashPassword()` - Hash password using bcrypt (12 rounds)
- `verifyPassword()` - Verify password against hash
- `generateToken()` - Generate random token (for email verification, etc.)
- `generateSecureToken()` - Generate secure crypto-based token
- `getTokenExpiration()` - Calculate token expiration date
- `isTokenExpired()` - Check if token is expired
- `generateSessionToken()` - Generate session token

**Usage**:
```typescript
import { generateTokenPair, hashPassword, verifyPassword } from '@workspace/server'

const tokens = generateTokenPair({ userId: user.id, email: user.email })
const hashedPassword = await hashPassword(password)
const isValid = await verifyPassword(password, hashedPassword)
```

---

## Secondary Utilities (Phase 1B)

### datetime.ts
**Purpose**: Date and time formatting, timezone handling, and date calculations

**Key Exports**:
- `toUTC()` - Convert date to UTC
- `formatDate()` - Format date to ISO string
- `getWeekNumber()` - Get week number of year (1-53)
- `getWeekStart()` - Get start of week (Monday)
- `getWeekEnd()` - Get end of week (Sunday)
- `getMonthStart()` - Get start of month
- `getMonthEnd()` - Get end of month
- `isExpired()` - Check if date is expired
- `getExpirationDate()` - Get expiration date from now
- `getEmailVerificationExpiration()` - Get email verification expiration
- `getPasswordResetExpiration()` - Get password reset expiration
- `daysBetween()` - Calculate days between dates
- `formatDateReadable()` - Format date to readable string
- `formatRelativeTime()` - Format date to relative time (e.g., "2 hours ago")

**Usage**:
```typescript
import { formatRelativeTime, getWeekStart, isExpired } from '@workspace/server'

const relative = formatRelativeTime(createdAt) // "2 hours ago"
const weekStart = getWeekStart()
if (isExpired(expiresAt)) {
  // Handle expiration
}
```

---

### responses.ts
**Purpose**: Standardized API response formatters

**Key Exports**:
- `createSuccessResponse()` - Create success response wrapper
- `createPaginatedResponse()` - Create paginated response
- `createErrorResponse()` - Create error response wrapper

**Usage**:
```typescript
import { createSuccessResponse, createPaginatedResponse } from '@workspace/server'

return createSuccessResponse(data, 'Operation successful')
return createPaginatedResponse(items, pagination)
```

---

### queries.ts
**Purpose**: Query builder utilities for database operations

**Key Exports**:
- `buildFilterQuery()` - Build filter query from input with field mappings
- `buildSortQuery()` - Build sort query (default: createdAt desc)
- `buildTextSearchQuery()` - Build text search query for multiple fields
- `buildDateRangeQuery()` - Build date range query
- `buildObjectIdQuery()` - Build ObjectId filter query
- `combineQueries()` - Combine multiple queries with AND logic
- `buildStatusQuery()` - Build status filter query

**Usage**:
```typescript
import { buildFilterQuery, buildTextSearchQuery, combineQueries } from '@workspace/server'

const filter = buildFilterQuery({ status: 'active', role: 'developer' })
const search = buildTextSearchQuery('john', ['firstName', 'lastName', 'email'])
const query = combineQueries(filter, search)
```

---

### transactions.ts
**Purpose**: Database transaction wrappers and error handling

**Key Exports**:
- `withTransaction()` - Execute function within a database transaction
- `withTransactionRetry()` - Retry transaction on conflict (with exponential backoff)
- `isTransactionError()` - Check if error is a transaction error

**Usage**:
```typescript
import { withTransaction } from '@workspace/server'

await withTransaction(async (session) => {
  await UserModel.create([user], { session })
  await ProfileModel.create([profile], { session })
})
```

---

### rateLimit.ts
**Purpose**: Rate limiting key generation and window calculations

**Key Exports**:
- `generateRateLimitKey()` - Generate rate limit key (user or IP based)
- `calculateRateLimitWindow()` - Calculate rate limit window
- `getRateLimitConfig()` - Get rate limit configuration for endpoint type
- `calculateRetryAfter()` - Calculate retry after time (seconds)

**Usage**:
```typescript
import { generateRateLimitKey, getRateLimitConfig } from '@workspace/server'

const key = generateRateLimitKey(userId, ipAddress, 'auth')
const config = getRateLimitConfig('auth')
```

---

### email.ts
**Purpose**: Email validation and template helpers

**Key Exports**:
- `isValidEmail()` - Validate email format
- `sanitizeEmail()` - Sanitize email (lowercase, trim)
- `formatEmailSubject()` - Format email subject with template variables
- `formatEmailTemplate()` - Format email template with data
- `getEmailDomain()` - Extract email domain
- `isEmailFromDomain()` - Check if email is from allowed domain

**Usage**:
```typescript
import { isValidEmail, sanitizeEmail, formatEmailTemplate } from '@workspace/server'

if (isValidEmail(email)) {
  const sanitized = sanitizeEmail(email)
  const content = formatEmailTemplate(template, { name: 'John' })
}
```

---

### files.ts
**Purpose**: File validation and processing helpers

**Key Exports**:
- `validateFileType()` - Validate file type against allowed types
- `validateFileSize()` - Validate file size against max size
- `validateFile()` - Validate file (type and size) for category
- `getFileExtension()` - Get file extension from filename
- `sanitizeFilename()` - Sanitize filename
- `generateUniqueFilename()` - Generate unique filename with user ID
- `formatFileSize()` - Format file size to human readable

**Usage**:
```typescript
import { validateFile, generateUniqueFilename, formatFileSize } from '@workspace/server'

validateFile({ name: 'avatar.jpg', size: 1024, type: 'image/jpeg' }, 'avatar')
const filename = generateUniqueFilename(originalFilename, userId)
const size = formatFileSize(1024000) // "1000 KB"
```

---

### typeGuards.ts
**Purpose**: TypeScript type guard functions for runtime type checking

**Key Exports**:
- `isObjectId()` - Check if value is a valid ObjectId
- `isString()` - Check if value is a string
- `isValidEmail()` - Check if value is a valid email
- `isNumber()` - Check if value is a number
- `isDate()` - Check if value is a date
- `isArray()` - Check if value is an array
- `isObject()` - Check if value is an object (not array, not null)
- `isDefined()` - Check if value is defined (not null, not undefined)
- `isEmpty()` - Check if value is empty

**Usage**:
```typescript
import { isObjectId, isString, isDefined } from '@workspace/server'

if (isObjectId(id)) {
  // TypeScript knows id is ObjectId here
}
if (isDefined(value)) {
  // TypeScript knows value is not null/undefined
}
```

---

## Dependencies

The utilities require the following npm packages (already added to `package.json`):

- `jsonwebtoken` - JWT token generation and verification
- `bcryptjs` - Password hashing
- `zod` - Schema validation
- `mongoose` - MongoDB object modeling
- `@trpc/server` - tRPC error handling

Type definitions:
- `@types/jsonwebtoken`
- `@types/bcryptjs`

## Usage Examples

### Complete Example: Creating a User with Validation

```typescript
import {
  ValidationError,
  hashPassword,
  generateTokenPair,
  validateObjectId,
  createSuccessResponse,
} from '@workspace/server'
import { emailSchema, passwordSchema } from '@workspace/server'

export async function createUser(input: CreateUserInput) {
  // Validate input
  const email = emailSchema.parse(input.email)
  const password = passwordSchema.parse(input.password)
  
  // Hash password
  const hashedPassword = await hashPassword(password)
  
  // Create user
  const user = await UserModel.create({
    email,
    password: hashedPassword,
  })
  
  // Generate tokens
  const tokens = generateTokenPair({
    userId: user.id,
    email: user.email,
    role: user.role,
  })
  
  return createSuccessResponse({ user, tokens })
}
```

### Complete Example: Paginated Query with Authorization

```typescript
import {
  requireRole,
  paginatedQuery,
  calculatePagination,
  createPaginationResponse,
} from '@workspace/server'
import { UserRole } from '@workspace/server/types'

export async function listUsers(input: PaginationInput, userRole: UserRole) {
  // Check authorization
  requireRole(userRole, UserRole.ADMIN)
  
  // Build query
  const query = {}
  
  // Execute paginated query
  const result = await paginatedQuery(
    UserModel,
    query,
    input,
    ['profile'], // populate
    { createdAt: -1 } // sort
  )
  
  return result
}
```

## Notes

- All utilities use ES modules (`import/export`)
- Error handling is consistent using custom error classes
- All ObjectId operations are type-safe
- Pagination defaults are centralized in constants
- All utilities are fully typed with TypeScript
- Utilities are designed to be composable and reusable

## Maintenance

When adding new utilities:
1. Create the utility file in `packages/server/src/utils/common/`
2. Export it from `packages/server/src/utils/common/index.ts`
3. Update this documentation file
4. Add usage examples if the utility has complex functionality
