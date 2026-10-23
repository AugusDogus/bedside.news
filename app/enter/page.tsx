import { Wordmark } from "@/components/wordmark";
import { EnterForm } from "./enter-form";

export default function EnterPage() {
  return (
    <main className="flex flex-1 flex-col">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center px-6">
        <Wordmark />
      </header>
      <div className="flex flex-1 items-center justify-center px-6 pb-16">
        <div className="w-full max-w-sm">
          <h1 className="mb-8 font-serif text-4xl leading-tight font-medium text-balance">
            Updates on <span className="text-sage">John</span>
          </h1>
          <EnterForm />
        </div>
      </div>
    </main>
  );
}
