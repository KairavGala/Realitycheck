/**
 * RealityCheck - Core Architecture Types
 */

export * from './scenarios';
export * from './simulation';

export interface SystemStatus {
  module: string;
  name: string;
  status: 'initialized' | 'planned' | 'in-progress' | 'complete';
  version: string;
}

export interface NavigationItem {
  title: string;
  href: string;
  disabled?: boolean;
}
