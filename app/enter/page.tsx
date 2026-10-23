import { EnterForm } from "./enter-form";

export default function EnterPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-6">
      <div className="w-full max-w-xs">
        <h1 className="font-serif text-5xl font-medium leading-none">
          John
        </h1>
        <p className="mt-3 mb-8 text-muted-foreground">
          Enter the password to see updates.
        </p>
        <EnterForm />
      </div>
    </main>
  );
}
