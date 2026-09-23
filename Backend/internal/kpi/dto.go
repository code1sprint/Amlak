package kpi

type TypeCount struct {
	Type  string `json:"type"`
	Count int64  `json:"count"`
}

type ConsultantTypeCount struct {
	ConsultantID string `json:"consultantId"`
	Type         string `json:"type"`
	Count        int64  `json:"count"`
}

type ConsultantCount struct {
	ConsultantID string `json:"consultantId"`
	Count        int64  `json:"count"`
}

type DealTypeKPI struct {
	Count      int64   `json:"count"`
	VolumeRial float64 `json:"volumeRial"`
}

type ConsultantDealKPI struct {
	ConsultantID string  `json:"consultantId"`
	Type         string  `json:"type"`
	Count        int64   `json:"count"`
	VolumeRial   float64 `json:"volumeRial"`
}

type PropertiesKPI struct {
	Count        int64             `json:"count"`
	ByConsultant []ConsultantCount `json:"byConsultant,omitempty"`
}

type ClosedDealsKPI struct {
	ByType       map[string]DealTypeKPI `json:"byType"`
	ByConsultant []ConsultantDealKPI    `json:"byConsultant,omitempty"`
}

type ResponseTimeKPI struct {
	MedianMinutes          float64 `json:"medianMinutes"`
	OnTimeRate             float64 `json:"onTimeRate"`
	SampleSize             int64   `json:"sampleSize"`
	ExcludedWithoutContact int64   `json:"excludedWithoutContact"`
}

type ConversionKPI struct {
	CohortSize      int64   `json:"cohortSize"`
	VisitRate       float64 `json:"visitRate"`
	DealRate        float64 `json:"dealRate"`
	VisitToDealRate float64 `json:"visitToDealRate"`
}

type FunnelKPI struct {
	CohortSize            int64              `json:"cohortSize"`
	Entered               map[string]int64   `json:"entered"`
	DropOff               map[string]float64 `json:"dropOff"`
	ClosedFromCohort      float64            `json:"closedFromCohort"`
	LostFromCohort        float64            `json:"lostFromCohort"`
	ClosedFromNegotiation float64            `json:"closedFromNegotiation"`
	LostFromNegotiation   float64            `json:"lostFromNegotiation"`
	OpenFromNegotiation   float64            `json:"openFromNegotiation"`
	Estimated             bool               `json:"estimated"`
}

type CycleKPI struct {
	LeadDaysMedian            *float64 `json:"leadDaysMedian,omitempty"`
	VisitLagDaysMedian        *float64 `json:"visitLagDaysMedian,omitempty"`
	DealDaysMedian            *float64 `json:"dealDaysMedian,omitempty"`
	AgreeLagDaysMedian        *float64 `json:"agreeLagDaysMedian,omitempty"`
	CloseAfterAgreeDaysMedian *float64 `json:"closeAfterAgreeDaysMedian,omitempty"`
	LeadSample                int64    `json:"leadSample"`
	VisitSample               int64    `json:"visitSample"`
	DealSample                int64    `json:"dealSample"`
	Estimated                 bool     `json:"estimated"`
}

type FollowUpOnTimeKPI struct {
	OnTimeRate         float64 `json:"onTimeRate"`
	SampleSize         int64   `json:"sampleSize"`
	ExcludedIncomplete int64   `json:"excludedIncomplete"`
	Estimated          bool    `json:"estimated,omitempty"`
}

type Response struct {
	From         string `json:"from"`
	To           string `json:"to"`
	Scope        string `json:"scope"`
	ConsultantID string `json:"consultantId,omitempty"`
	Estimated    bool   `json:"estimated"`

	ActivitiesByType       []TypeCount           `json:"activitiesByType"`
	ActivitiesByConsultant []ConsultantTypeCount `json:"activitiesByConsultant,omitempty"`
	PropertiesRegistered   PropertiesKPI         `json:"propertiesRegistered"`
	ClosedDeals            ClosedDealsKPI        `json:"closedDeals"`
	ResponseTime           ResponseTimeKPI       `json:"responseTime"`
	Conversion             ConversionKPI         `json:"conversion"`
	Funnel                 FunnelKPI             `json:"funnel"`
	Cycle                  CycleKPI              `json:"cycle"`
	FollowUpOnTime         FollowUpOnTimeKPI     `json:"followUpOnTime"`
}

type Query struct {
	From         string
	To           string
	ConsultantID string
}
