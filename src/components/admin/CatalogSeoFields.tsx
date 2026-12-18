import type { CatalogSeo } from "@/types";

interface CatalogSeoFieldsProps {
  value: CatalogSeo;
  onChange: (value: CatalogSeo) => void;
}

export default function CatalogSeoFields({ value, onChange }: CatalogSeoFieldsProps) {
  return (
    <fieldset className="space-y-4 rounded-md border p-4">
      <legend className="px-1 text-sm font-semibold">Metadados para buscadores</legend>
      <p className="text-sm text-muted-foreground">
        Opcional. Se ficar vazio, o site gera esses dados com o nome e a descrição do serviço.
      </p>
      <div>
        <label htmlFor="catalog-meta-title" className="mb-2 block text-sm font-medium">
          Meta title (até 60 caracteres)
        </label>
        <input
          id="catalog-meta-title"
          type="text"
          value={value.title}
          maxLength={60}
          onChange={(event) => onChange({ ...value, title: event.target.value })}
          className="w-full rounded border px-3 py-2"
        />
        <p className="mt-1 text-xs text-gray-500">{value.title.length}/60 caracteres</p>
      </div>
      <div>
        <label htmlFor="catalog-meta-description" className="mb-2 block text-sm font-medium">
          Meta description (até 160 caracteres)
        </label>
        <textarea
          id="catalog-meta-description"
          value={value.description}
          maxLength={160}
          onChange={(event) => onChange({ ...value, description: event.target.value })}
          className="w-full rounded border px-3 py-2"
          rows={3}
        />
        <p className="mt-1 text-xs text-gray-500">{value.description.length}/160 caracteres</p>
      </div>
    </fieldset>
  );
}
