package property

import "time"

func ToResponse(p *Property) *PropertyResponse {
	if p == nil {
		return nil
	}
	images := p.Images
	if images == nil {
		images = []string{}
	}
	deed := p.DeedStatuses
	if deed == nil {
		deed = []string{}
	}
	amenities := p.Amenities
	if amenities == nil {
		amenities = []string{}
	}
	followers := p.FollowerIDs
	if followers == nil {
		followers = []string{}
	}

	resp := &PropertyResponse{
		ID:                      p.ID,
		Code:                    p.Code,
		Title:                   p.Title,
		Address:                 p.Address,
		City:                    p.City,
		District:                p.District,
		Area:                    p.Area,
		LandArea:                p.LandArea,
		VillaStructureType:      p.VillaStructureType,
		VillaPosition:           p.VillaPosition,
		LandWidth:               p.LandWidth,
		LandDepth:               p.LandDepth,
		PassageWidth:            p.PassageWidth,
		BuildingDensity:         p.BuildingDensity,
		OccupancyRatio:          p.OccupancyRatio,
		AllowedFloors:           p.AllowedFloors,
		LandPlacement:           p.LandPlacement,
		LandUseType:             p.LandUseType,
		HasDilapidatedBuilding:  p.HasDilapidatedBuilding,
		ExistingBuildingArea:    p.ExistingBuildingArea,
		HasMunicipalCorrection:  p.HasMunicipalCorrection,
		MunicipalCorrectionArea: p.MunicipalCorrectionArea,
		Exchangeable:            p.Exchangeable,
		LandSuitabilities:       stringSlicesOrEmpty(p.LandSuitabilities),
		ConstructionPermit:      p.ConstructionPermit,
		HasThreePhasePower:      p.HasThreePhasePower,
		CommercialGroundFloor:   p.CommercialGroundFloor,
		RequiredParkingCount:    p.RequiredParkingCount,
		IndustrialStructureType: p.IndustrialStructureType,
		CeilingHeight:           p.CeilingHeight,
		PowerAmperage:           p.PowerAmperage,
		ShopFrontage:            p.ShopFrontage,
		ShopFloor:               p.ShopFloor,
		ShopPlacement:           p.ShopPlacement,
		ShopTenure:              p.ShopTenure,
		ShopOccupancy:           p.ShopOccupancy,
		Price:                   p.Price,
		Mortgage:                p.Mortgage,
		Rent:                    p.Rent,
		RentContractType:        p.RentContractType,
		VacancyStatus:           p.VacancyStatus,
		LeaseDuration:           p.LeaseDuration,
		Furnishing:              p.Furnishing,
		RentConvertible:         p.RentConvertible,
		ConversionRate:          p.ConversionRate,
		MonthlyCharge:           p.MonthlyCharge,
		RentPaymentDue:          p.RentPaymentDue,
		PetsAllowed:             p.PetsAllowed,
		UtilitiesPayer:          p.UtilitiesPayer,
		CommercialRentSubject:   p.CommercialRentSubject,
		PropertyType:            p.PropertyType,
		Rooms:                   p.Rooms,
		MasterRooms:             p.MasterRooms,
		Floor:                   p.Floor,
		Parking:                 p.Parking,
		Elevator:                p.Elevator,
		ElevatorType:            p.ElevatorType,
		Warehouse:               p.Warehouse,
		Images:                  images,
		Coordinates:             p.Coordinates,
		Status:                  p.Status,
		OwnerCustomerID:         p.OwnerCustomerID,
		OwnerID:                 p.OwnerCustomerID,
		ConsultantID:            p.ConsultantID,
		ConsultantName:          p.ConsultantName,
		Description:             p.Description,
		DealType:                p.DealType,
		ListingMode:             p.ListingMode,
		UsageType:               p.UsageType,
		UsageTypes:              stringSlicesOrEmpty(p.UsageTypes),
		UsageSections:           cloneUsageSections(p.UsageSections),
		Province:                p.Province,
		Street:                  p.Street,
		Alley:                   p.Alley,
		Plaque:                  p.Plaque,
		UnitNumber:              p.UnitNumber,
		BuildingFloors:          p.BuildingFloors,
		UnitsPerFloor:           p.UnitsPerFloor,
		BuildingAge:             p.BuildingAge,
		FullAddress:             p.FullAddress,
		ProjectName:             p.ProjectName,
		DeveloperName:           p.DeveloperName,
		ProjectPhase:            p.ProjectPhase,
		UnitUnassigned:          p.UnitUnassigned,
		ExpectedDeliveryJalali:  p.ExpectedDeliveryJalali,
		ExpectedDeliverySeason:  p.ExpectedDeliverySeason,
		ConstructionProgress:    p.ConstructionProgress,
		ProgressPercent:         p.ProgressPercent,
		DownPayment:             p.DownPayment,
		InstallmentCount:        p.InstallmentCount,
		InstallmentAmount:       p.InstallmentAmount,
		DeliveryPayment:         p.DeliveryPayment,
		PreSaleContractStatus:   p.PreSaleContractStatus,
		HasBuildingPermit:       p.HasBuildingPermit,
		PricePerMeter:           p.PricePerMeter,
		PriceNegotiable:         p.PriceNegotiable,
		PaymentCash:             p.PaymentCash,
		PaymentInstallment:      p.PaymentInstallment,
		PaymentBarter:           p.PaymentBarter,
		PriceNotes:              p.PriceNotes,
		ArchitectureStyle:       p.ArchitectureStyle,
		ParkingType:             p.ParkingType,
		FacadeMaterial:          p.FacadeMaterial,
		FlooringType:            p.FlooringType,
		CabinetType:             p.CabinetType,
		GuardName:               p.GuardName,
		GuardPhone:              p.GuardPhone,
		PropertyCondition:       p.PropertyCondition,
		UnitPosition:            p.UnitPosition,
		Orientation:             p.Orientation,
		DeedStatuses:            deed,
		DeliveryStatus:          p.DeliveryStatus,
		Amenities:               amenities,
		OwnerName:               p.OwnerName,
		OwnerMobile:             p.OwnerMobile,
		IntroductionMethod:      p.IntroductionMethod,
		HideOwnerPhone:          p.HideOwnerPhone,
		OwnerPhoneHidden:        false,
		CanManage:               false,
		FileOwnership:           p.FileOwnership,
		FileScope:               p.FileScope,
		PublishNationalNetwork:  p.PublishNationalNetwork,
		PublishToSite:          p.PublishToSite,
		SoldAt:                 p.SoldAt,
		IsConfidential:          p.IsConfidential,
		FollowerIDs:             followers,
		PrivateNotes:            p.PrivateNotes,
		PublicNotes:             p.PublicNotes,
		CoverImageIndex:         p.CoverImageIndex,
		Participation:           cloneParticipation(p.Participation),
		CreatedAt:               p.CreatedAt.UTC().Format(time.RFC3339),
		UpdatedAt:               p.UpdatedAt.UTC().Format(time.RFC3339),
	}
	if p.OriginalConsultantID != "" || p.OriginalConsultantName != "" {
		resp.OriginalConsultantID = p.OriginalConsultantID
		resp.OriginalConsultantName = p.OriginalConsultantName
		if p.OwnershipTransferredAt != nil {
			resp.OwnershipTransferredAt = p.OwnershipTransferredAt.UTC().Format(time.RFC3339)
		}
		resp.OwnershipTransferredBy = p.OwnershipTransferredBy
	}
	return resp
}

func ToResponseList(items []*Property) []*PropertyResponse {
	out := make([]*PropertyResponse, 0, len(items))
	for _, item := range items {
		out = append(out, ToResponse(item))
	}
	return out
}

func BuildPagination(page, limit int, total int64) PaginationMeta {
	if page < 1 {
		page = 1
	}
	if limit < 1 {
		limit = 10
	}
	totalPages := int(total) / limit
	if int(total)%limit != 0 {
		totalPages++
	}
	if total == 0 {
		totalPages = 0
	}
	return PaginationMeta{
		Page:        page,
		Limit:       limit,
		Total:       total,
		TotalPages:  totalPages,
		HasNextPage: page < totalPages,
		HasPrevPage: page > 1 && totalPages > 0,
	}
}

func cloneParticipation(p *ParticipationDetails) *ParticipationDetails {
	if p == nil {
		return nil
	}
	cp := *p
	if p.Owners != nil {
		cp.Owners = append([]ParticipationOwner(nil), p.Owners...)
	} else {
		cp.Owners = []ParticipationOwner{}
	}
	if p.Documents != nil {
		cp.Documents = append([]string(nil), p.Documents...)
	} else {
		cp.Documents = []string{}
	}
	return &cp
}

func stringSlicesOrEmpty(in []string) []string {
	if in == nil {
		return []string{}
	}
	return in
}
