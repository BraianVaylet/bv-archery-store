import {
  type Category,
  CONDITIONS,
  DISCIPLINES,
  LIMITS,
  PROVINCES,
  type Score,
  textLength,
} from '@bas/shared';
import { type ReactNode, useState } from 'react';
import { MemoryRouter } from 'react-router';
import type { Listing } from '../api/listings.ts';
import { Button } from '../components/Button.tsx';
import { buttonStyle } from '../components/buttonStyle.ts';
import { CategoryStrip } from '../components/CategoryStrip.tsx';
import { ChipGroup, ChipRadios } from '../components/Chip.tsx';
import { Dialog, initialFocus } from '../components/Dialog.tsx';
import { Logo, ProgressDiana, Rating } from '../components/Diana.tsx';
import { Field } from '../components/Field.tsx';
import { Form } from '../components/Form.tsx';
import { ListingCard } from '../components/ListingCard.tsx';
import { RatingInput } from '../components/RatingInput.tsx';
import { EmptyState, ErrorState, LoadingState, Skeleton } from '../components/States.tsx';
import { ToastProvider, useToast } from '../components/Toast.tsx';

/** Todos los componentes juntos, en `/gallery.html` con `pnpm dev`. No va en el build. */

const options = <T extends string>(catalog: Readonly<Record<T, string>>) =>
  (Object.entries(catalog) as [T, string][]).map(([value, label]) => ({ value, label }));

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="flex flex-col gap-4 border-line border-t py-8">
    <h2 className="font-bold font-display text-heading">{title}</h2>
    {children}
  </section>
);

function Buttons() {
  const [pending, setPending] = useState(false);
  return (
    <div className="flex flex-wrap gap-3">
      <Button pending={pending} onClick={() => setPending(true)}>
        Publicar
      </Button>
      <Button variant="secondary" onClick={() => setPending(false)}>
        Frenar
      </Button>
      <Button variant="text">Limpiar</Button>
      <a href="#campos" className={buttonStyle('secondary')}>
        Ir a los campos
      </a>
    </div>
  );
}

function Fields() {
  const [title, setTitle] = useState('');
  const [errors, setErrors] = useState<{ title: string; province: string } | null>(null);
  return (
    <Form
      errors={errors}
      onSubmit={() =>
        setErrors({ title: 'Escribí al menos 5 caracteres.', province: 'Elegí una provincia.' })
      }
      className="flex flex-col gap-6"
    >
      <Field
        label="Título"
        help="Qué es, marca y modelo."
        remaining={LIMITS.title.max - textLength(title)}
        error={errors?.title}
      >
        {(control) => (
          <input {...control} value={title} onChange={(event) => setTitle(event.target.value)} />
        )}
      </Field>
      <Field label="Descripción">
        {(control) => (
          <textarea
            {...control}
            rows={4}
            placeholder="Cuánto uso tiene, qué incluye y cómo la entregás"
          />
        )}
      </Field>
      <Field label="Provincia" error={errors?.province}>
        {(control) => (
          <select {...control} defaultValue="">
            <option value="">Elegí una</option>
            {options(PROVINCES).map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Button type="submit">Enviar</Button>
    </Form>
  );
}

function Chips() {
  const [disciplines, setDisciplines] = useState<string[]>([]);
  const [condition, setCondition] = useState<string[]>([]);
  const [currency, setCurrency] = useState('ARS');
  return (
    <>
      <ChipGroup
        label="Disciplina"
        options={options(DISCIPLINES)}
        value={disciplines}
        onChange={setDisciplines}
        multiple
      />
      <ChipGroup
        label="Estado"
        options={options(CONDITIONS)}
        value={condition}
        onChange={setCondition}
      />
      <ChipRadios
        label="Moneda"
        options={[
          { value: 'ARS', label: '$ Pesos' },
          { value: 'USD', label: 'US$ Dólares' },
        ]}
        value={currency}
        onChange={setCurrency}
      />
    </>
  );
}

function Dialogs() {
  const [open, setOpen] = useState(false);
  const toast = useToast();
  const remove = () => {
    setOpen(false);
    toast('Publicación borrada');
  };
  return (
    <>
      <Button variant="danger" onClick={() => setOpen(true)}>
        Borrar publicación
      </Button>
      <Button variant="secondary" onClick={() => toast('Link copiado')}>
        Copiar link
      </Button>
      <Dialog open={open} title="¿Borrar esta publicación?" onClose={() => setOpen(false)}>
        <p>No se puede deshacer.</p>
        <Button variant="danger" onClick={remove}>
          Borrar
        </Button>
        <Button variant="secondary" ref={initialFocus} onClick={() => setOpen(false)}>
          Cancelar
        </Button>
      </Dialog>
    </>
  );
}

function Dianas() {
  const [score, setScore] = useState<Score | null>(null);
  return (
    <>
      <div className="flex gap-3">
        <Logo />
        <span className="rounded-box bg-text p-3">
          <Logo />
        </span>
        <span className="rounded-box bg-accent p-3">
          <Logo tone="onAccent" />
        </span>
        <Logo tone="mono" />
      </div>
      <Rating average={4.9} />
      <Rating average={null} />
      <div className="flex items-center gap-4">
        <ProgressDiana done={3} total={7} />
        <p>3 de 7 datos</p>
      </div>
      <RatingInput label="Puntaje" value={score} onChange={setScore} />
    </>
  );
}

const LISTING: Listing = {
  shortId: 'galeria001',
  title: 'Mira Shibuya Ultima II RC',
  price: { amount: 285_000, currency: 'ARS' },
  condition: 'used',
  province: 'B',
  city: 'Bahía Blanca',
  cover: { id: '3f1e9a52-7b0c-4c55-9d3e-0a1b2c3d4e5f', width: 1600, height: 1200 },
  publishedAt: '2026-12-01T12:00:00.000Z',
};

function Listings() {
  const [category, setCategory] = useState<Category[]>(['bows']);
  return (
    <MemoryRouter>
      <CategoryStrip value={category} onChange={setCategory} />
      <ul className="grid grid-cols-2 gap-3.5">
        <ListingCard listing={LISTING} position={0} featured />
        <ListingCard listing={{ ...LISTING, condition: null }} position={1} />
        <ListingCard
          listing={{ ...LISTING, price: { amount: 350, currency: 'USD' } }}
          position={2}
        />
      </ul>
    </MemoryRouter>
  );
}

export function Gallery() {
  return (
    <ToastProvider>
      <main className="mx-auto max-w-phone p-4">
        <h1 className="pb-8 font-display font-extrabold text-title">Galería de componentes</h1>
        <Section title="Botones">
          <Buttons />
        </Section>
        <div id="campos" />
        <Section title="Campos">
          <Fields />
        </Section>
        <Section title="Chips">
          <Chips />
        </Section>
        <Section title="Diana">
          <Dianas />
        </Section>
        <Section title="Diálogo y aviso">
          <Dialogs />
        </Section>
        <Section title="Categorías y tarjetas">
          <Listings />
        </Section>
        <Section title="Carga">
          <LoadingState label="Cargando publicaciones">
            <div className="grid grid-cols-2 gap-3">
              <Skeleton className="aspect-square" />
              <Skeleton className="aspect-square" />
            </div>
          </LoadingState>
        </Section>
        <Section title="Vacío">
          <EmptyState title="Todavía no hay publicaciones." action={<Button>Vender</Button>}>
            Sé el primero en vender.
          </EmptyState>
        </Section>
        <Section title="Error">
          <ErrorState reference="k3v9q1" onRetry={() => {}} />
        </Section>
      </main>
    </ToastProvider>
  );
}
