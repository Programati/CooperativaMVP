type AdminOptionPageProps = {
  title: string;
  description: string;
};

export function AdminOptionPage({
  title,
  description,
}: AdminOptionPageProps) {
  return (
    <section className="flex flex-col gap-2">
      <h1 className="font-heading text-base font-semibold tracking-tight">
        {title}
      </h1>
      <p className="max-w-3xl text-sm text-muted-foreground">{description}</p>
    </section>
  );
}
