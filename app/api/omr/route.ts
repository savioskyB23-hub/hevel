import { NextResponse } from 'next/server';

// Emplacement prévu pour le micro-service Audiveris (Docker).
// Tant qu'il n'est pas relié, l'application indique que la saisie manuelle est disponible.
export async function POST() {
  return NextResponse.json(
    {
      status: 'not_configured',
      message: "Le moteur de reconnaissance Audiveris n'est pas encore connecté. Utilisez l'édition manuelle note par note.",
    },
    { status: 501 }
  );
}
