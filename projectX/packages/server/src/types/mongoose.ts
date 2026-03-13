/**
 * Mongoose utility types
 * Provides types for working with lean documents and other Mongoose patterns
 */

import type { Document, Types } from 'mongoose'

/**
 * Extracts the plain data type from a Mongoose Document interface.
 * Use this when returning data from .lean() queries.
 * 
 * @example
 * // In model file:
 * export interface IUserData {
 *   name: string
 *   email: string
 * }
 * export interface IUser extends IUserData, Document {}
 * 
 * // In service:
 * async getUser(id: string): Promise<IUserData | null> {
 *   return User.findById(id).lean()
 * }
 */

/**
 * Type for lean document results - removes Document methods
 * This handles the FlattenMaps issue with .lean() queries
 */
export type LeanDoc<T> = T extends Document
  ? Omit<T, keyof Document> & { _id: Types.ObjectId }
  : T

/**
 * Type for array of lean documents
 */
export type LeanDocArray<T> = LeanDoc<T>[]

/**
 * Base data interface - extend this for model data without Document methods
 * Use this pattern for all new models:
 * 
 * @example
 * export interface IUserAchievementData {
 *   userId: Types.ObjectId
 *   achievementId: Types.ObjectId
 *   unlockedAt: Date
 * }
 * export interface IUserAchievement extends IUserAchievementData, Document {}
 */
export interface BaseModelData {
  _id?: Types.ObjectId
  createdAt?: Date
  updatedAt?: Date
}
