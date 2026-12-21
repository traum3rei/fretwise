import type { Entry } from "./progress";
// Schema contract for the migration. Regenerate from the target project after linking.
export type Database = {
  public: {
    Tables: {
      events: {
        Row: Entry & { owner: string };
        Insert: Entry & { owner?: string };
        Update: never;
        Relationships: [];
      };
    };
    Views: Record<never, never>;
    Functions: {
      delete_account: { Args: Record<never, never>; Returns: undefined };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};
