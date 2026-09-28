package property

import "testing"

func TestValidateShopFields(t *testing.T) {
	if err := validateShopFields(TypeApartment, 0, "", "", "", ""); err != nil {
		t.Fatalf("non-shop should skip: %v", err)
	}
	if err := validateShopFields(TypeLand, 0, "", "", "", ""); err != nil {
		t.Fatalf("land should skip shop rules: %v", err)
	}
	err := validateShopFields(
		TypeShop,
		4.5,
		ShopFloorGround,
		ShopPlacementMall,
		ShopTenureGoodwill,
		ShopOccupancyVacant,
	)
	if err != nil {
		t.Fatalf("valid shop: %v", err)
	}
	if err := validateShopFields(TypeShop, 0, ShopFloorUpper, ShopPlacementAlley, ShopTenureOwnership, ShopOccupancyOperating); err == nil {
		t.Fatal("missing frontage should fail")
	}
	if err := validateShopFields(TypeShop, 3, "", ShopPlacementCorner, ShopTenureOwnership, ShopOccupancyTenanted); err == nil {
		t.Fatal("missing floor should fail")
	}
	if err := validateShopFields(TypeShop, 3, ShopFloorBasement, "ROOF", ShopTenureBusinessRight, ShopOccupancyOperating); err == nil {
		t.Fatal("invalid placement should fail")
	}
}
