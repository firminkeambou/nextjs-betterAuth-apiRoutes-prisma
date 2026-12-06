// src/app/api/reviews/route.ts
import { NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { auth } from '@/app/lib/auth';
import { prisma } from '@/app/lib/prisma';

// GET: Fetch all reviews with author details  : /api/reviews
export async function GET() {
  try {
    const reviews = await prisma.review.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            image: true,
          },
        },
      },
    });

    return NextResponse.json({ reviews }, { status: 200 });
  } catch (error) {
    console.error('[GET /api/reviews] Error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch reviews' },
      { status: 500 },
    );
  }
}

// POST: Create a new review (Protected by Better Auth)
export async function POST(request: Request) {
  try {
    // 1. Verify Better Auth session from request headers
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session || !session.user) {
      return NextResponse.json(
        { error: 'Unauthorized. Please sign in to post a review.' },
        { status: 401 },
      );
    }

    // 2. Parse and validate request body
    const body = await request.json();
    const rating = Number(body.rating);
    const comment = typeof body.comment === 'string' ? body.comment.trim() : '';

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: 'Rating must be an integer between 1 and 5.' },
        { status: 400 },
      );
    }

    if (comment.length < 3 || comment.length > 1000) {
      return NextResponse.json(
        { error: 'Comment must be between 3 and 1000 characters.' },
        { status: 400 },
      );
    }

    // 3. Push review to Supabase via Prisma 7
    const review = await prisma.review.create({
      data: {
        rating,
        comment,
        userId: session.user.id,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            image: true,
          },
        },
      },
    });

    return NextResponse.json({ review }, { status: 201 });
  } catch (error) {
    console.error('[POST /api/reviews] Error:', error);
    return NextResponse.json(
      { error: 'Failed to submit review' },
      { status: 500 },
    );
  }
}
