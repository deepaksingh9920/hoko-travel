import { BadRequestException } from '@nestjs/common';
import { ServiceType } from '@prisma/client';
import { validateServiceDetails } from './service-details.validator';

describe('validateServiceDetails', () => {
  it('validates FLIGHT details and rejects V1 out-of-scope margin/cost fields', () => {
    const valid = validateServiceDetails(ServiceType.FLIGHT, {
      origin: 'BOM',
      destination: 'DXB',
      airline: 'Emirates',
      flightNumber: 'EK501',
    });
    expect(valid).toEqual({
      origin: 'BOM',
      destination: 'DXB',
      airline: 'Emirates',
      flightNumber: 'EK501',
    });

    expect(() =>
      validateServiceDetails(ServiceType.FLIGHT, {
        origin: 'BOM',
        destination: 'DXB',
        supplierCost: 15000,
      }),
    ).toThrow(BadRequestException);
  });

  it('validates FLIGHT trip type and segments', () => {
    expect(
      validateServiceDetails(ServiceType.FLIGHT, {
        origin: 'BOM',
        destination: 'DXB',
        tripType: 'ROUND_TRIP',
        segments: 'BOM–DXB',
      }),
    ).toEqual({
      origin: 'BOM',
      destination: 'DXB',
      tripType: 'ROUND_TRIP',
      segments: 'BOM–DXB',
    });

    expect(() =>
      validateServiceDetails(ServiceType.FLIGHT, {
        origin: 'BOM',
        destination: 'DXB',
        tripType: 'SOMETHING_ELSE',
      }),
    ).toThrow(BadRequestException);
  });

  it('validates HOTEL checkOut > checkIn', () => {
    expect(() =>
      validateServiceDetails(ServiceType.HOTEL, {
        hotelName: 'Atlantis',
        city: 'Dubai',
        checkIn: '2026-12-20',
        checkOut: '2026-12-18',
      }),
    ).toThrow(BadRequestException);
  });
});
