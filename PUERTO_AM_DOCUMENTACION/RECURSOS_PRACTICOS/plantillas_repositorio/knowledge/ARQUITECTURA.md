# ARQUITECTURA (alto nivel)
Google Drive (entradas) → n8n (lectura, validación, normalización) → reglas de conciliación
→ Supabase (datos estructurados) → Dashboard privado (Supabase Auth + RLS).
OpenRouter: solo para clasificación/interpretación, con datos minimizados.
