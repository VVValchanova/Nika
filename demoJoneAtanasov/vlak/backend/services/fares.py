from decimal import ROUND_HALF_UP, Decimal

EUR = "EUR"
BGN = "BGN"
LEV_PER_EURO = Decimal("1.95583")


def lev_minor_to_euro_minor(amount: int | Decimal) -> int:
    return int((Decimal(amount) / LEV_PER_EURO).quantize(Decimal(1), rounding=ROUND_HALF_UP))


def legacy_leg_fare(minutes: int, klass: int) -> int:
    fare = Decimal(300) + Decimal("4.5") * minutes
    if klass == 1:
        fare *= Decimal("1.4")
    return int(fare.quantize(Decimal(1), rounding=ROUND_HALF_UP))


def fare_for_journey(legs, klass: int) -> int:
    return lev_minor_to_euro_minor(sum(legacy_leg_fare(leg["minutes"], klass) for leg in legs))
