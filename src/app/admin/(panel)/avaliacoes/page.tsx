import type { Metadata } from "next";
import { deleteReview, moveReview, saveGoogleRating, saveReview } from "@/app/admin/actions/content";
import { AdminForm, EditDialog, Field, MoveButtons } from "@/components/admin/forms";
import { Stars } from "@/components/ui/stars";
import { requireAdmin } from "@/lib/auth";
import type { GoogleReview } from "@/types/content";

export const metadata: Metadata = { title: "Avaliações" };

function ReviewFields({ r }: { r?: GoogleReview }) {
  const p = r ? `${r.id}-` : "novo-";
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {r && <input type="hidden" name="id" value={r.id} />}
      <Field label="Nome da pessoa" name={`${p}author_name`} field="author_name"><input id={`${p}author_name`} name="author_name" defaultValue={r?.author_name} required maxLength={60} className="field" /></Field>
      <Field label="Quantidade de estrelas" name={`${p}rating`} field="rating">
        <select id={`${p}rating`} name="rating" defaultValue={r?.rating ?? 5} className="field">
          {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} {n === 1 ? "estrela" : "estrelas"}</option>)}
        </select>
      </Field>
      <div className="sm:col-span-2"><Field label="Descrição da avaliação" name={`${p}body`} field="body"><textarea id={`${p}body`} name="body" rows={4} defaultValue={r?.body} required maxLength={500} className="field" /></Field></div>
      <label className="flex min-h-11 items-center gap-3 sm:col-span-2"><input type="checkbox" name="published" defaultChecked={r?.published ?? true} className="h-5 w-5 accent-brand" /> Avaliação visível no site</label>
    </div>
  );
}

export default async function ReviewsPage() {
  const { supabase } = await requireAdmin();
  const [list, settings] = await Promise.all([
    supabase.from("google_reviews").select("*").order("sort_order").order("created_at"),
    supabase.from("site_settings").select("google_rating").eq("id", 1).maybeSingle(),
  ]);
  const reviews = (list.data ?? []) as GoogleReview[];
  const rating = (settings.data as { google_rating?: number | string | null } | null)?.google_rating;
  const ratingValue = rating == null ? null : Number(rating);

  return (
    <>
      <h1 className="section-title">Avaliações do Google</h1>
      <p className="mt-2 text-muted">Cadastre aqui as avaliações que aparecem no site. Elas não são buscadas do Google automaticamente.</p>

      <section aria-labelledby="nota" className="card mt-8 p-6">
        <h2 id="nota" className="font-display text-xl font-semibold">Nota geral da loja</h2>
        <p className="mt-1 text-sm text-muted">Informe a nota que aparece no Google (de 1 a 5, por exemplo 4,8). No site ela é mostrada em estrelas. Deixe vazio para não exibir.</p>
        {ratingValue !== null && <div className="mt-3"><Stars value={ratingValue} /></div>}
        <AdminForm action={saveGoogleRating} className="mt-4 flex flex-wrap items-end gap-4">
          <Field label="Nota geral" name="google_rating" hint="Use ponto ou vírgula, com uma casa decimal.">
            <input id="google_rating" name="google_rating" inputMode="decimal" defaultValue={ratingValue === null ? "" : String(ratingValue).replace(".", ",")} className="field max-w-40" />
          </Field>
        </AdminForm>
      </section>

      <ul className="mt-8 space-y-4">
        {reviews.map((r) => (
          <li key={r.id} className="card p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-display text-lg font-semibold">{r.author_name}</h2>
                <Stars value={r.rating} className="h-4 w-4" />
                <p className={`mt-1 text-xs font-medium ${r.published ? "text-green-800" : "text-muted"}`}>{r.published ? "Visível" : "Oculta"}</p>
                <p className="mt-1 line-clamp-2 text-sm text-muted">{r.body}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <EditDialog title={`Editar avaliação de ${r.author_name}`}>
                  <AdminForm action={saveReview} className="space-y-4"><ReviewFields r={r} /></AdminForm>
                </EditDialog>
                <AdminForm action={deleteReview} className="flex items-center gap-2" variant="danger" submitLabel="Excluir" iconOnly confirmMessage={`Excluir a avaliação de ${r.author_name}? Esta ação não pode ser desfeita.`}>
                  <input type="hidden" name="id" value={r.id} />
                </AdminForm>
                <MoveButtons action={moveReview} id={r.id} name={r.author_name} />
              </div>
            </div>
          </li>
        ))}
        {reviews.length === 0 && <li className="text-muted">Nenhuma avaliação cadastrada.</li>}
      </ul>

      <section aria-labelledby="nova" className="card mt-10 p-6">
        <h2 id="nova" className="font-display text-xl font-semibold">Nova avaliação</h2>
        <AdminForm action={saveReview} submitLabel="Criar avaliação" resetOnSuccess className="mt-4 space-y-4"><ReviewFields /></AdminForm>
      </section>
    </>
  );
}
