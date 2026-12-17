# Oportia

**Discover. Verify. Apply.**

Oportia is a mobile-first global opportunity discovery platform for scholarships, jobs, grants, fellowships, competitions and related programmes.

## Project source

This repository is the independent GitHub backup destination for the existing Oportia application currently hosted on Floot. The application uses the existing Supabase project; this repository must not create a replacement database or migrate/delete existing data.

## Critical publishing rule

Imported opportunities must remain pending/unverified drafts. Only an administrator may publish an opportunity after checking its source, deadline, eligibility and requirements and recording a public HTTPS evidence URL.

## Safety and credentials

Never commit Supabase service-role keys, database passwords, access tokens, private credentials or user data. The frontend's Supabase URL and publishable key are public client configuration, not service-role credentials.

## Current backup status

The initial repository setup is complete. Application source transfer and verification are still in progress; do not treat this README-only commit as a complete backup.
