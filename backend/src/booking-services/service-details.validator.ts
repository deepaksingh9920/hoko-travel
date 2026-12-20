import { BadRequestException } from '@nestjs/common';
import { Prisma, ServiceType } from '@prisma/client';
import {
  optionalDate,
  optionalString,
  requireDate,
  requireInt,
  requireObject,
  requireString,
} from '../common/utils/validation.util';

const OUT_OF_SCOPE_KEYS = [
  'supplierCost',
  'costPrice',
  'margin',
  'commission',
  'markup',
];

function rejectOutOfScopeKeys(details: Record<string, unknown>): void {
  for (const key of OUT_OF_SCOPE_KEYS) {
    if (key in details) {
      throw new BadRequestException(
        `Field "${key}" in service details is out of scope for V1`,
      );
    }
  }
}

export function validateServiceDetails(
  serviceType: ServiceType,
  rawDetails: unknown,
): Prisma.InputJsonValue {
  const details = requireObject(rawDetails, 'details');
  rejectOutOfScopeKeys(details);

  switch (serviceType) {
    case ServiceType.FLIGHT: {
      const origin = requireString(details.origin, 'details.origin', {
        minLength: 2,
        maxLength: 60,
      });
      const destination = requireString(
        details.destination,
        'details.destination',
        { minLength: 2, maxLength: 60 },
      );
      const airline = optionalString(details.airline, 'details.airline', {
        maxLength: 80,
      });
      const flightNumber = optionalString(
        details.flightNumber,
        'details.flightNumber',
        { maxLength: 20 },
      );
      const tripType = optionalString(details.tripType, 'details.tripType', {
        maxLength: 20,
      });
      if (tripType && tripType !== 'ONE_WAY' && tripType !== 'ROUND_TRIP') {
        throw new BadRequestException(
          'details.tripType must be one of: ONE_WAY, ROUND_TRIP',
        );
      }
      const segments = optionalString(details.segments, 'details.segments', {
        maxLength: 120,
      });
      const pnr = optionalString(details.pnr, 'details.pnr', { maxLength: 20 });
      const departureDate = optionalDate(
        details.departureDate,
        'details.departureDate',
      );
      const returnDate = optionalDate(details.returnDate, 'details.returnDate');
      const cabinClass = optionalString(
        details.cabinClass,
        'details.cabinClass',
        { maxLength: 30 },
      );

      if (
        departureDate &&
        returnDate &&
        returnDate.getTime() < departureDate.getTime()
      ) {
        throw new BadRequestException(
          'details.returnDate cannot be earlier than details.departureDate',
        );
      }

      return {
        origin,
        destination,
        ...(airline ? { airline } : {}),
        ...(flightNumber ? { flightNumber } : {}),
        ...(tripType ? { tripType } : {}),
        ...(segments ? { segments } : {}),
        ...(pnr ? { pnr } : {}),
        ...(departureDate
          ? { departureDate: departureDate.toISOString() }
          : {}),
        ...(returnDate ? { returnDate: returnDate.toISOString() } : {}),
        ...(cabinClass ? { cabinClass } : {}),
      };
    }

    case ServiceType.VISA: {
      const country = requireString(details.country, 'details.country', {
        minLength: 2,
        maxLength: 80,
      });
      const visaType = requireString(details.visaType, 'details.visaType', {
        minLength: 2,
        maxLength: 80,
      });
      const processingType = optionalString(
        details.processingType,
        'details.processingType',
        { maxLength: 40 },
      );
      const applicantCount =
        details.applicantCount !== undefined
          ? requireInt(details.applicantCount, 'details.applicantCount', {
              min: 1,
              max: 100,
            })
          : undefined;

      return {
        country,
        visaType,
        ...(processingType ? { processingType } : {}),
        ...(applicantCount !== undefined ? { applicantCount } : {}),
      };
    }

    case ServiceType.PASSPORT: {
      const applicationType = requireString(
        details.applicationType,
        'details.applicationType',
        { minLength: 2, maxLength: 40 },
      ).toUpperCase();
      const allowedTypes = new Set(['NEW', 'RENEWAL', 'REISSUE', 'CORRECTION']);
      if (!allowedTypes.has(applicationType)) {
        throw new BadRequestException(
          'details.applicationType must be one of: NEW, RENEWAL, REISSUE, CORRECTION',
        );
      }
      const officeCity = optionalString(
        details.officeCity,
        'details.officeCity',
        { maxLength: 80 },
      );

      return {
        applicationType,
        ...(officeCity ? { officeCity } : {}),
      };
    }

    case ServiceType.HOTEL: {
      const hotelName = requireString(details.hotelName, 'details.hotelName', {
        minLength: 2,
        maxLength: 160,
      });
      const city = requireString(details.city, 'details.city', {
        minLength: 2,
        maxLength: 80,
      });
      const checkIn = requireDate(details.checkIn, 'details.checkIn');
      const checkOut = requireDate(details.checkOut, 'details.checkOut');
      if (checkOut.getTime() <= checkIn.getTime()) {
        throw new BadRequestException(
          'details.checkOut must be after details.checkIn',
        );
      }
      const rooms =
        details.rooms !== undefined
          ? requireInt(details.rooms, 'details.rooms', { min: 1, max: 100 })
          : undefined;
      const mealPlan = optionalString(details.mealPlan, 'details.mealPlan', {
        maxLength: 40,
      });

      return {
        hotelName,
        city,
        checkIn: checkIn.toISOString(),
        checkOut: checkOut.toISOString(),
        ...(rooms !== undefined ? { rooms } : {}),
        ...(mealPlan ? { mealPlan } : {}),
      };
    }

    case ServiceType.PACKAGE: {
      const packageName = requireString(
        details.packageName,
        'details.packageName',
        { minLength: 2, maxLength: 160 },
      );
      const nights = requireInt(details.nights, 'details.nights', {
        min: 1,
        max: 365,
      });
      const destination = optionalString(
        details.destination,
        'details.destination',
        { maxLength: 120 },
      );
      let inclusions: string[] | undefined;
      if (details.inclusions !== undefined) {
        if (!Array.isArray(details.inclusions)) {
          throw new BadRequestException(
            'details.inclusions must be an array of strings',
          );
        }
        inclusions = details.inclusions.map((item, idx) =>
          requireString(item, `details.inclusions[${idx}]`, {
            minLength: 1,
            maxLength: 120,
          }),
        );
      }

      return {
        packageName,
        nights,
        ...(destination ? { destination } : {}),
        ...(inclusions ? { inclusions } : {}),
      };
    }
  }
}
