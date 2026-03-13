/**
 * Authorization and permission checking utilities
 * Provides role-based access control and ownership validation
 */

import { Types } from 'mongoose'
import { AuthorizationError } from './errors.js'
import { UserRole, type UserRoleType } from '../../types/enums.js'

/**
 * Check if user has required role
 */
export function checkRole(
  userRole: UserRoleType | undefined,
  requiredRole: UserRoleType | UserRoleType[]
): boolean {
  if (!userRole) return false
  
  const requiredRoles = Array.isArray(requiredRole) ? requiredRole : [requiredRole]
  return requiredRoles.includes(userRole)
}

/**
 * Check if user has required role, throw if not
 */
export function requireRole(
  userRole: UserRoleType | undefined,
  requiredRole: UserRoleType | UserRoleType[],
  message?: string
): void {
  if (!checkRole(userRole, requiredRole)) {
    throw new AuthorizationError(
      message || `This action requires ${Array.isArray(requiredRole) ? requiredRole.join(' or ') : requiredRole} role`
    )
  }
}

/**
 * Check if user owns resource (by ID comparison)
 */
export function isOwner(
  resourceOwnerId: string | Types.ObjectId | null | undefined,
  userId: string | Types.ObjectId | null | undefined
): boolean {
  if (!resourceOwnerId || !userId) return false
  
  const ownerId = resourceOwnerId instanceof Types.ObjectId 
    ? resourceOwnerId.toString() 
    : resourceOwnerId
  const user = userId instanceof Types.ObjectId 
    ? userId.toString() 
    : userId
    
  return ownerId === user
}

/**
 * Require ownership, throw if user doesn't own resource
 */
export function requireOwnership(
  resourceOwnerId: string | Types.ObjectId | null | undefined,
  userId: string | Types.ObjectId | null | undefined,
  resourceName: string = 'Resource'
): void {
  if (!isOwner(resourceOwnerId, userId)) {
    throw new AuthorizationError(
      `You do not have permission to modify this ${resourceName.toLowerCase()}`
    )
  }
}

/**
 * Check if user can modify resource
 * User can modify if they own it OR have admin/moderator role
 */
export function canModify(
  resourceOwnerId: string | Types.ObjectId | null | undefined,
  userId: string | Types.ObjectId | null | undefined,
  userRole?: UserRoleType
): boolean {
  // Check ownership
  if (isOwner(resourceOwnerId, userId)) {
    return true
  }
  
  // Check if user is admin or moderator
  if (userRole && (userRole === UserRole.ADMIN || userRole === UserRole.MODERATOR)) {
    return true
  }
  
  return false
}

/**
 * Require modification permission, throw if not allowed
 */
export function requireModifyPermission(
  resourceOwnerId: string | Types.ObjectId | null | undefined,
  userId: string | Types.ObjectId | null | undefined,
  userRole?: UserRoleType,
  resourceName: string = 'Resource'
): void {
  if (!canModify(resourceOwnerId, userId, userRole)) {
    throw new AuthorizationError(
      `You do not have permission to modify this ${resourceName.toLowerCase()}`
    )
  }
}

/**
 * Extract owner ID from resource
 */
export function getResourceOwnerId<T extends {
  authorId?: Types.ObjectId | string
  userId?: Types.ObjectId | string
  ownerId?: Types.ObjectId | string
}>(resource: T): string | null {
  const ownerId = resource.authorId || resource.userId || resource.ownerId
  if (!ownerId) return null
  return ownerId instanceof Types.ObjectId ? ownerId.toString() : ownerId
}

/**
 * Check if user is admin
 */
export function isAdmin(userRole?: UserRoleType): boolean {
  return userRole === UserRole.ADMIN
}

/**
 * Check if user is moderator or admin
 */
export function isModeratorOrAdmin(userRole?: UserRoleType): boolean {
  return userRole === UserRole.MODERATOR || userRole === UserRole.ADMIN
}

/**
 * Check if user is employer
 */
export function isEmployer(userRole?: UserRoleType): boolean {
  return userRole === UserRole.EMPLOYER
}

/**
 * Require admin role
 */
export function requireAdmin(userRole?: UserRoleType): void {
  if (!isAdmin(userRole)) {
    throw new AuthorizationError('This action requires administrator privileges')
  }
}

/**
 * Require moderator or admin role
 */
export function requireModeratorOrAdmin(userRole?: UserRoleType): void {
  if (!isModeratorOrAdmin(userRole)) {
    throw new AuthorizationError('This action requires moderator or administrator privileges')
  }
}
