// Laravel'in döndürdüğü genel hata formatı
export interface LaravelErrorBody {
  message: string;
  errors?: Record<string, string[]>;
}

// Laravel resource collection — pagination meta
export interface PaginatedResponse<T> {
  data: T[];
  links?: {
    first?: string | null;
    last?: string | null;
    prev?: string | null;
    next?: string | null;
  };
  meta?: {
    current_page: number;
    from: number | null;
    last_page: number;
    per_page: number;
    to: number | null;
    total: number;
    path?: string;
    links?: Array<{ url: string | null; label: string; active: boolean }>;
  };
}

// Tek kaynak ResourceShow → { data: T }
export interface ResourceResponse<T> {
  data: T;
}
