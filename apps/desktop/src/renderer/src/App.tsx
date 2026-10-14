
import { useState } from 'react'
import { Button } from '@/components/ui/button'

function App(): React.JSX.Element {
  const [contador, setContador] = useState(0)

  return (
<div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-blue-950 text-white">
      <h1 className="text-3xl font-bold text-blue-600">
        Rafitas Games
      </h1>

      <p className="text-gray-600">
        Electron + React + Tailwind + shadcn/ui
      </p>

      <p className="text-2xl font-semibold">
        Contador: {contador}
      </p>

      <Button onClick={() => setContador(contador + 1)}>
        Aumentar contador
      </Button>
    </div>
  )
}

export default App
