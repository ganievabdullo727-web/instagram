-- Аккаунти хизматии админ дар байни одамон намоён нест.
ALTER TABLE "User" ADD COLUMN "isHidden" BOOLEAN NOT NULL DEFAULT false;
