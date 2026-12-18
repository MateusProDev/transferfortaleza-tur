import { requireAdminSession } from "@/lib/admin-api-auth";
import { NextRequest, NextResponse } from "next/server";
import { adminTourService } from "@/lib/admin-firestore-services";
import { getCachedTourById, revalidateCatalogPages } from "@/lib/public-data-cache";
import { adminDb } from "@/lib/firebase-admin";
import { getCatalogWriteError } from "@/lib/catalog-api-errors";

export const dynamic = "force-dynamic";
export const revalidate = 0;

// GET /api/tours/[id] - Get single tour
export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const tour = await getCachedTourById(params.id);
    if (!tour) {
      return NextResponse.json(
        { error: "Tour not found" },
        { status: 404 }
      );
    }
    return NextResponse.json(tour);
  } catch (error) {
    console.error("Error fetching tour:", error);
    return NextResponse.json(
      { error: "Failed to fetch tour" },
      { status: 500 }
    );
  }
}

// PUT /api/tours/[id] - Update tour
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const authResult = await requireAdminSession(request);
  if (authResult instanceof NextResponse) return authResult;
  if (!adminDb) {
    console.error("Firebase Admin Firestore is not configured; refusing to update tour.");
    return NextResponse.json(
      { error: "Edição indisponível: o Firebase Admin não está configurado no servidor." },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    await adminTourService.update(params.id, body);
    revalidateCatalogPages();
    return NextResponse.json({ message: "Tour updated successfully" });
  } catch (error) {
    console.error("Error updating tour:", error);
    return NextResponse.json(
      getCatalogWriteError(error, "Não foi possível atualizar o passeio."),
      { status: 500 }
    );
  }
}

// DELETE /api/tours/[id] - Delete tour
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const authResult = await requireAdminSession(request);
  if (authResult instanceof NextResponse) return authResult;
  if (!adminDb) {
    console.error("Firebase Admin Firestore is not configured; refusing to delete tour.");
    return NextResponse.json(
      { error: "Exclusão indisponível: o Firebase Admin não está configurado no servidor." },
      { status: 503 }
    );
  }

  try {
    await adminTourService.delete(params.id);
    revalidateCatalogPages();
    return NextResponse.json({ message: "Tour deleted successfully" });
  } catch (error) {
    console.error("Error deleting tour:", error);
    return NextResponse.json(
      getCatalogWriteError(error, "Não foi possível excluir o passeio."),
      { status: 500 }
    );
  }
}
