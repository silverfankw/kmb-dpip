import {
	AppToolbar, Background, Footer, RouteQueryInput, ErrorMessage,
	ControlPanel, MainDisplayPanel, AuxiliaryDisplayPanel, LoadingSpinner,
	WideMonitorBezel
} from '@components'

import { lazy, memo, Suspense, useRef, useCallback, useEffect, useMemo, useState } from 'react'
import { shallowEqual, useSelector, useDispatch } from 'react-redux'
import { useKeyboardNavigation, useLocalStorageState, useWindowSize } from "@hooks"
import { Progress } from '@radix-ui/themes'
import { MapPin } from 'lucide-react'
import { FeatureErrorBoundary } from '@components/Common/FeatureErrorBoundary'
import ResizableMonitorShell from '@components/Layout/ResizableMonitorShell'
import {
	readStoredCompartmentVariant,
	saveCompartmentVariant,
} from '@components/BusCompartment/busCompartmentProjection'
import '@styles/routeSearch/routeQuerySection.css'

import { getAppTextConfig } from '@components/sharedComponentConfig'
import { getRoutesThunk } from "@store/routeSlice"
import { buildRouteSelectionKey } from '@store/storeConfig'
import { buildStoredSelection, buildCtbStops, buildCtbDisplayData } from './utils/common/appData.js'
import { resolveWelcomeStop } from './utils/routeData/routeDataAdapters.js'
import {
	buildStopDisplaySyncKey,
	getStopRawEn,
	getStopRawZh,
} from './utils/routeData/stopNameFormatters.js'
import {
	changeBoundThunk, selectRouteThunk,
	setCurrentStopIndex, toPrevStop, toNextStop,
	selectIsBoundSwitchable,
} from '@store/routeSelectionSlice'

const BusDisplay = lazy(() => import('@components/DPIP/CTB/BusDisplay'))
const CustomRoutePage = lazy(() =>
	import('@components/CustomRoute/CustomRoutePage').then(module => ({ default: module.CustomRoutePage }))
)
const SimulatorRouteMap = lazy(() =>
	import('@components/RouteMap/SimulatorRouteMap').then(module => ({ default: module.SimulatorRouteMap }))
)
const BusCompartmentScene = lazy(() => import('@components/BusCompartment/BusCompartmentScene'))

// Semantic CSS class names; layout and monitor styles are defined in appChrome.css & routeQuerySection.css.
const styles = {
	rootContainer: "app-layout",
	contentContainer: "app-content",
	querySection: "query-section",
	queryStatusLabel: "query-section__label",
	queryStatusValue: "query-section__value",
	queryStatusSummary: "query-section__summary",
	queryStatusProgress: "query-section__progress",
	queryStatusProgressMetric: "query-section__progress-metric",
	queryStatusProgressBar: "query-section__progress-bar",
	queryStatusCurrent: "query-section__current",
	queryStatusStopName: "query-section__value query-section__stop-name",
	queryStatusEmpty: "query-section__empty",
	controlPanelOrderSection: "app-control-panel-section",
	screenPanelSection: "app-monitors",
	monitorShell: "app-monitor-shell app-monitor-shell--normal",
	monitorShellWide: "app-monitor-shell app-monitor-shell--wide",
	monitorShellWideFlat: "app-monitor-shell app-monitor-shell--wide app-monitor-shell--wide-flat",
	monitorStyle: "app-monitor app-monitor--normal",
	mainMonitorWideStyle: "app-monitor app-monitor--wide",
}

const RouteStatusBar = memo(function RouteStatusBar({
	isKmb,
	queryRoute,
	ctbStopIndex,
	hasQueryRoute,
	uiMode,
	language,
}) {
	const kmbStopIndex = useSelector(state => (isKmb ? state.routeSelection.currentStopIndex : 0))
	const queryStopIndex = isKmb ? kmbStopIndex : ctbStopIndex
	const appText = getAppTextConfig(language)
	const totalStops = queryRoute?.stops?.length ?? 0
	const currentStop = queryRoute?.stops?.[queryStopIndex]
	const currentStopSummary = totalStops > 0 ? `${queryStopIndex + 1} / ${totalStops}` : '-'

	return (
		<section className={styles.querySection} data-theme={uiMode} aria-label={appText.routeProgressLabel}>
			{hasQueryRoute && currentStop ? (
				<div className={styles.queryStatusSummary} aria-live="polite" aria-atomic="true">
					<div className={styles.queryStatusProgress}>
						<span className={styles.queryStatusLabel}>{appText.stopCountLabel}</span>
						<div className={styles.queryStatusProgressMetric}>
							<span
								className={styles.queryStatusValue}
								style={{ minWidth: `${String(totalStops).length * 2 + 3}ch` }}
							>{currentStopSummary}</span>
							<Progress
								className={styles.queryStatusProgressBar}
								size="1"
								radius="full"
								max={totalStops}
								value={queryStopIndex + 1}
								aria-label={appText.routeProgressLabel}
							/>
						</div>
					</div>
					<div className={styles.queryStatusCurrent}>
						<span className={styles.queryStatusLabel}><MapPin size={14} aria-hidden="true" />{appText.currentStopLabel}</span>
						<span className={styles.queryStatusStopName}>{currentStop[language === 'en' ? 'en' : 'zh']}</span>
					</div>
				</div>
			) : (
				<div className={styles.queryStatusEmpty}>
					<MapPin size={20} aria-hidden="true" />
					<p>{appText.routeSearchEmpty}</p>
				</div>
			)}
		</section>
	)
})

const KmbSelectionPersistence = memo(function KmbSelectionPersistence({
	isUserSelectedRoute,
	routeDetail,
	saveToLocalStorage,
	saveToLocalStorageNow,
}) {
	const currentStopIndex = useSelector(state => state.routeSelection.currentStopIndex)
	const storedSelectionRef = useRef({ isUserSelectedRoute, routeDetail, currentStopIndex })

	useEffect(() => {
		storedSelectionRef.current = { isUserSelectedRoute, routeDetail, currentStopIndex }
		if (isUserSelectedRoute && routeDetail && Object.keys(routeDetail).length > 0) {
			const dataToStore = buildStoredSelection(routeDetail, currentStopIndex, true)

			if (dataToStore) {
				saveToLocalStorage(dataToStore)
			}
		}
	}, [isUserSelectedRoute, routeDetail, currentStopIndex, saveToLocalStorage])

	useEffect(() => {
		const handleBeforeUnload = () => {
			const { isUserSelectedRoute: hasRoute, routeDetail: detail, currentStopIndex: stopIdx } = storedSelectionRef.current
			if (hasRoute && detail && Object.keys(detail).length > 0) {
				const dataToStore = buildStoredSelection(detail, stopIdx)

				if (dataToStore) {
					saveToLocalStorageNow(dataToStore)
				}
			}
		}

		window.addEventListener('beforeunload', handleBeforeUnload)
		return () => window.removeEventListener('beforeunload', handleBeforeUnload)
	}, [saveToLocalStorageNow])

	return null
})

const ConnectedSimulatorRouteMap = memo(function ConnectedSimulatorRouteMap({
	isKmb,
	routeDetail,
	ctbStopIndex,
	operator,
	uiMode,
	language,
	onSelectStopIndex,
	onClose,
}) {
	const kmbStopIndex = useSelector(state => (isKmb ? state.routeSelection.currentStopIndex : 0))
	return (
		<SimulatorRouteMap
			routeDetail={routeDetail}
			currentStopIndex={isKmb ? kmbStopIndex : ctbStopIndex}
			operator={operator}
			uiMode={uiMode}
			language={language}
			onSelectStopIndex={onSelectStopIndex}
			onClose={onClose}
		/>
	)
})

const ConnectedBusCompartment = memo(function ConnectedBusCompartment({
	variant,
	uiMode,
	company,
	mainContent,
	auxContent,
}) {
	const stopPressed = useSelector(state => state.userPreference.stopPressed)
	const { currentStopZh, currentStopEn, stopSyncKey } = useSelector(state => {
		const { isUserSelectedRoute, routeDetail, currentStopIndex } = state.routeSelection
		if (!isUserSelectedRoute || !routeDetail?.stops?.length) {
			const defaultWelcome = resolveWelcomeStop('', state.route.welcomeStops)
			const zhRaw = getStopRawZh(defaultWelcome)
			const enRaw = getStopRawEn(defaultWelcome)
			return {
				currentStopZh: zhRaw,
				currentStopEn: enRaw,
				stopSyncKey: buildStopDisplaySyncKey({ routeKey: 'default', stopIndex: 0, zhRaw, enRaw }),
			}
		}
		const routeKey = buildRouteSelectionKey(routeDetail)
		if (currentStopIndex === 0) {
			const welcomeStop = resolveWelcomeStop(routeDetail.route, state.route.welcomeStops)
			const resolvedWelcome = routeDetail.firstStopWelcome?.id === welcomeStop.id
				? routeDetail.firstStopWelcome
				: welcomeStop
			const zhRaw = getStopRawZh(resolvedWelcome)
			const enRaw = getStopRawEn(resolvedWelcome)
			return {
				currentStopZh: zhRaw,
				currentStopEn: enRaw,
				stopSyncKey: buildStopDisplaySyncKey({ routeKey, stopIndex: 0, zhRaw, enRaw }),
			}
		}
		const stop = routeDetail.stops[currentStopIndex] ?? routeDetail.stops[0]
		const zhRaw = getStopRawZh(stop)
		const enRaw = getStopRawEn(stop)
		return {
			currentStopZh: zhRaw,
			currentStopEn: enRaw,
			stopSyncKey: buildStopDisplaySyncKey({ routeKey, stopIndex: currentStopIndex, zhRaw, enRaw }),
		}
	}, shallowEqual)

	return (
		<BusCompartmentScene
			variant={variant}
			uiMode={uiMode}
			company={company}
			stopPressed={stopPressed}
			currentStopZh={currentStopZh}
			currentStopEn={currentStopEn}
			stopSyncKey={stopSyncKey}
			mainContent={mainContent}
			auxContent={auxContent}
		/>
	)
})

const MAIN_MONITOR_MODES = ['normal', 'wide-flat', 'wide-trapezoid']

const App = () => {

	const dispatch = useDispatch()
	const { width } = useWindowSize()
	const showStatusInHeader = width > 1280
	const [company, setCompany] = useState('kmb')
	const [isCustomRouteOpen, setIsCustomRouteOpen] = useState(false)
	const [isRouteMapOpen, setIsRouteMapOpen] = useState(false)
	const [ctbRoute, setCtbRoute] = useState(null)
	const [ctbStopIndex, setCtbStopIndex] = useState(0)
	const isKmb = company === 'kmb'
	const [compartmentVariant, setCompartmentVariant] = useState(readStoredCompartmentVariant)
	const isCompartmentActive = isKmb && compartmentVariant !== 'off'
	const [mainMonitorMode, setMainMonitorMode] = useState('normal')
	const isMainMonitorWide = mainMonitorMode !== 'normal'
	const isMainMonitorWideFlat = mainMonitorMode === 'wide-flat'
	const isMainMonitorWideTrapezoid = mainMonitorMode === 'wide-trapezoid'
	const { hasStoredData, storedData, saveToLocalStorage, saveToLocalStorageNow, clearStoredData } = useLocalStorageState()
	const hasRestoredSelectionRef = useRef(false)
	const { isUserSelectedRoute, loadingError, routeDetail } = useSelector(state => ({
		isUserSelectedRoute: state.routeSelection.isUserSelectedRoute,
		loadingError: state.routeSelection.loadingError,
		routeDetail: state.routeSelection.routeDetail,
	}), shallowEqual)
	const { routes, ctbRoutes, isRoutesLoaded, routeLoadError } = useSelector(state => ({
		routes: state.route.routes,
		ctbRoutes: state.route.ctbRoutes,
		isRoutesLoaded: state.route.isLoaded,
		routeLoadError: state.route.error,
	}), shallowEqual)
	const { uiMode, language } = useSelector(state => ({
		uiMode: state.userPreference.uiMode,
		language: state.userPreference.language,
	}), shallowEqual)
	const driverInfo = useSelector(state => isKmb ? null : state.userPreference.driverInfo)
	const isBoundSwitchable = useSelector(selectIsBoundSwitchable)
	const appText = getAppTextConfig(language)
	const queryRoute = isKmb ? routeDetail : ctbRoute
	const hasQueryRoute = isKmb ? isUserSelectedRoute : Boolean(ctbRoute)
	const isUpperDeckCompartment = isCompartmentActive && compartmentVariant === 'upper-deck'
	const isCompartmentMonitorIntegrated = isCompartmentActive && !isCustomRouteOpen && !routeLoadError && !loadingError
	const mainMonitorStyle = isMainMonitorWide ? styles.mainMonitorWideStyle : styles.monitorStyle
	const ctbStops = useMemo(() => buildCtbStops(ctbRoute), [ctbRoute])
	const ctbDisplayData = useMemo(
		() => buildCtbDisplayData(ctbRoute, ctbStops, ctbStopIndex, driverInfo, isKmb),
		[ctbRoute, ctbStops, ctbStopIndex, driverInfo, isKmb]
	)
	const selectCtbRoute = useCallback(route => {
		setCtbRoute(route)
		setCtbStopIndex(0)
	}, [])
	const oppositeCtbRoute = useMemo(() => {
		if (!ctbRoute || !['I', 'O'].includes(ctbRoute.bound)) return null
		const key = buildRouteSelectionKey({ ...ctbRoute, bound: ctbRoute.bound === 'I' ? 'O' : 'I' })
		return ctbRoutes.find(route => buildRouteSelectionKey(route) === key) ?? null
	}, [ctbRoute, ctbRoutes])
	const ctbNavigation = useMemo(() => ({
		canPrev: ctbStopIndex > 0,
		canNext: ctbStopIndex < (ctbRoute?.stops.length ?? 0) - 1,
		canReset: ctbStopIndex > 0,
		canSwitchDirection: Boolean(oppositeCtbRoute),
		onPrev: () => setCtbStopIndex(index => Math.max(0, index - 1)),
		onNext: () => setCtbStopIndex(index => Math.max(0, Math.min((ctbRoute?.stops.length ?? 0) - 1, index + 1))),
		onReset: () => setCtbStopIndex(0),
		onSwitchDirection: () => { if (oppositeCtbRoute) selectCtbRoute(oppositeCtbRoute) },
	}), [ctbStopIndex, ctbRoute, oppositeCtbRoute, selectCtbRoute])
	const toggleMainMonitorStyle = useCallback(() => {
		if (isCompartmentActive) return
		setMainMonitorMode(mode => MAIN_MONITOR_MODES[(MAIN_MONITOR_MODES.indexOf(mode) + 1) % MAIN_MONITOR_MODES.length])
	}, [isCompartmentActive])
	const toggleCustomRoutePage = useCallback(() => setIsCustomRouteOpen(open => !open), [])
	const closeCustomRoutePage = useCallback(() => setIsCustomRouteOpen(false), [])
	const toggleRouteMap = useCallback(() => setIsRouteMapOpen(open => !open), [])
	const closeRouteMap = useCallback(() => setIsRouteMapOpen(false), [])
	const handleCompartmentVariantChange = useCallback((nextVariant) => {
		setCompartmentVariant(nextVariant)
		saveCompartmentVariant(nextVariant)
	}, [])
	const handleSelectKmbStopIndex = useCallback(idx => { dispatch(setCurrentStopIndex(idx)) }, [dispatch])
	const handleRetryLoadRoutes = useCallback(() => { dispatch(getRoutesThunk({ force: true })) }, [dispatch])
	const handlePrevKmbStop = useCallback(() => { dispatch(toPrevStop()) }, [dispatch])
	const handleNextKmbStop = useCallback(() => { dispatch(toNextStop()) }, [dispatch])
	const handleResetKmbStop = useCallback(() => { dispatch(setCurrentStopIndex(0)) }, [dispatch])
	const handleSwitchKmbBound = useCallback(() => { dispatch(changeBoundThunk()) }, [dispatch])
	const handleApplyCustomRoute = useCallback((customRoute) => {
		if (customRoute.operator === 'ctb') {
			selectCtbRoute(customRoute)
		} else {
			dispatch(selectRouteThunk({
				routeDetail: customRoute,
				routes: [customRoute, ...routes.filter(item => item.customId !== customRoute.customId)],
			}))
		}
		setIsCustomRouteOpen(false)
	}, [dispatch, routes, selectCtbRoute])

	// Load route data into Redux once on startup
	useEffect(() => {
		dispatch(getRoutesThunk()).catch(error => {
			console.error('Error loading routes:', error)
		})
	}, [dispatch])

	// Check if stored data in localStorage
	const handleRestoreSelection = useCallback(async () => {
		if (storedData && isRoutesLoaded && routes.length > 0) {
			const storedKey = buildRouteSelectionKey(storedData)
			if (!routes.some(route => buildRouteSelectionKey(route) === storedKey)) {
				clearStoredData()
				return
			}
			try {
				const selectedRoute = await dispatch(selectRouteThunk({ routeDetail: storedData, routes })).unwrap()
				const restoredIndex = Number.isInteger(storedData.currentStopIndex)
					? Math.max(0, Math.min(storedData.currentStopIndex, selectedRoute.stops.length - 1)) : 0
				dispatch(setCurrentStopIndex(restoredIndex))
			} catch (error) {
				console.error('Error restoring selection:', error)
			}
		}
	}, [dispatch, storedData, isRoutesLoaded, routes, clearStoredData])

	useEffect(() => {
		if (hasRestoredSelectionRef.current || !hasStoredData || !isRoutesLoaded || routes.length === 0) return

		// Saving progress updates storedData too; only restore it during startup.
		hasRestoredSelectionRef.current = true
		if (!isUserSelectedRoute) {
			handleRestoreSelection()
		}
	}, [hasStoredData, isRoutesLoaded, routes, handleRestoreSelection, isUserSelectedRoute])

	// Ref used for full screen function
	const mainScreenTarget = useRef(null)
	const secScreenTarget = useRef(null)

	// Hook to register keyboard event
	useKeyboardNavigation({
		onPrev: isKmb ? handlePrevKmbStop : ctbNavigation.onPrev,
		onNext: isKmb ? handleNextKmbStop : ctbNavigation.onNext,
		onHome: isKmb ? handleResetKmbStop : ctbNavigation.onReset,
		onEnd: isKmb ? (isBoundSwitchable ? handleSwitchKmbBound : undefined)
			: (ctbNavigation.canSwitchDirection ? ctbNavigation.onSwitchDirection : undefined),
		isUserSelectedRoute: isKmb ? isUserSelectedRoute : Boolean(ctbRoute?.stops.length),
		debounceMs: 0,
		isDisabled: isCustomRouteOpen,
	})

	const routeStatus = (
		<RouteStatusBar
			isKmb={isKmb}
			queryRoute={queryRoute}
			ctbStopIndex={ctbStopIndex}
			hasQueryRoute={hasQueryRoute}
			uiMode={uiMode}
			language={language}
		/>
	)

	return (
		<>
			<KmbSelectionPersistence
				isUserSelectedRoute={isUserSelectedRoute}
				routeDetail={routeDetail}
				saveToLocalStorage={saveToLocalStorage}
				saveToLocalStorageNow={saveToLocalStorageNow}
			/>
			{isCompartmentActive ? (
				<FeatureErrorBoundary feature="3D bus compartment">
					<Suspense fallback={<Background uiMode={uiMode} company={company} />}>
						<ConnectedBusCompartment
							variant={compartmentVariant}
							uiMode={uiMode}
							company={company}
							mainContent={isCompartmentMonitorIntegrated && !isUpperDeckCompartment ? (
								<MainDisplayPanel
									monitorStyle={styles.monitorStyle}
									screenTarget={mainScreenTarget}
									isWide={false} />
							) : null}
							auxContent={isCompartmentMonitorIntegrated && isUpperDeckCompartment ? (
								<AuxiliaryDisplayPanel
									monitorStyle={styles.monitorStyle}
									screenTarget={secScreenTarget} />
							) : null}
						/>
					</Suspense>
				</FeatureErrorBoundary>
			) : (
				<Background uiMode={uiMode} company={company} />
			)}

			{/* rootContainer to footer to stick at bottom */}
			<div
				className={styles.rootContainer}
				data-company={company}
				data-theme={uiMode}
				data-compartment-active={isCompartmentActive}
				data-compartment-integrated={isCompartmentMonitorIntegrated}
			>
				<div className={styles.contentContainer} tabIndex={1}>
					<AppToolbar
						company={company}
						onCompanyChange={setCompany}
						routeStatus={!isCustomRouteOpen && showStatusInHeader ? routeStatus : null}
						isCustomRouteOpen={isCustomRouteOpen}
						onToggleCustomRoute={toggleCustomRoutePage}
					>
						{!isCustomRouteOpen && (
							<RouteQueryInput
								key={company}
								operator={company}
								selectedRoute={isKmb ? undefined : ctbRoute}
								onRouteSelect={isKmb ? undefined : selectCtbRoute}
								label={appText.routeLabel}
							/>
						)}
					</AppToolbar>

					{isCustomRouteOpen ? (
						<Suspense fallback={<LoadingSpinner />}>
							<CustomRoutePage
								operator={company}
								onBack={closeCustomRoutePage}
								onApplyRoute={handleApplyCustomRoute}
							/>
						</Suspense>
					) : (
					<div
						id={`company-panel-${company}`}
						role="region"
						aria-label={appText.companyNames[company]}
						tabIndex={0}
						className="app-company-panel"
					>
					{!showStatusInHeader && routeStatus}

					{isRouteMapOpen && (
						<div className="order-3 w-full">
							<Suspense fallback={<LoadingSpinner />}>
								<ConnectedSimulatorRouteMap
									isKmb={isKmb}
									routeDetail={queryRoute}
									ctbStopIndex={ctbStopIndex}
									operator={company}
									uiMode={uiMode}
									language={language}
									onSelectStopIndex={isKmb ? handleSelectKmbStopIndex : setCtbStopIndex}
									onClose={closeRouteMap}
								/>
							</Suspense>
						</div>
					)}

					{/* DPIP main screen with full details */}
					<section className={styles.screenPanelSection}>
						{!isKmb ? (
							<>
								{routeLoadError && <ErrorMessage error={routeLoadError} onRetry={handleRetryLoadRoutes} />}
								<ResizableMonitorShell key="ctb-main" className={`${styles.monitorShell} monitor-resize--ctb`}
									monitorId="ctb-main" aspectRatio={16 / 9} startAtMaximum
									label={language === 'en' ? 'Resize main monitor' : '調整主螢幕大小'}
									resetLabel={language === 'en' ? 'Double-click to reset size' : '雙擊重設大小'}>
									<div ref={mainScreenTarget} className={`${styles.monitorStyle} app-monitor--ctb`}>
										<FeatureErrorBoundary feature="CTB monitor">
											<Suspense fallback={<LoadingSpinner />}>
												<BusDisplay data={ctbDisplayData} />
											</Suspense>
										</FeatureErrorBoundary>
									</div>
								</ResizableMonitorShell>
							</>
						) : routeLoadError || loadingError ?
							(<ErrorMessage error={routeLoadError || loadingError} onRetry={routeLoadError ? handleRetryLoadRoutes : undefined} />) :
							isCompartmentMonitorIntegrated ? null :
							(<>
								<ResizableMonitorShell
									className={isMainMonitorWideFlat ? styles.monitorShellWideFlat : isMainMonitorWideTrapezoid ? styles.monitorShellWide : styles.monitorShell}
									monitorId="main"
									label={language === 'en' ? 'Resize main monitor' : '調整主螢幕大小'}
									resetLabel={language === 'en' ? 'Double-click to reset size' : '雙擊重設大小'}
									enabled={!isMainMonitorWide}>
									{isMainMonitorWideTrapezoid && <WideMonitorBezel />}
									<MainDisplayPanel
										monitorStyle={mainMonitorStyle}
										screenTarget={mainScreenTarget}
										isWide={isMainMonitorWide} />
								</ResizableMonitorShell>
								<ResizableMonitorShell className={styles.monitorShell} monitorId="auxiliary"
									label={language === 'en' ? 'Resize auxiliary monitor' : '調整副螢幕大小'}
									resetLabel={language === 'en' ? 'Double-click to reset size' : '雙擊重設大小'}>
									<AuxiliaryDisplayPanel monitorStyle={styles.monitorStyle} screenTarget={secScreenTarget} />
								</ResizableMonitorShell>
							</>)}
					</section>

					{/* Control Panel with buttons and switches to control DPIP */}
					<section className={styles.controlPanelOrderSection}>
						<ControlPanel
							key={company}
							operator={company}
							navigation={isKmb ? undefined : ctbNavigation}
							routeSelected={isKmb ? isUserSelectedRoute : Boolean(ctbRoute?.stops.length)}
							uiMode={uiMode}
							mainScreenTarget={mainScreenTarget}
							secScreenTarget={secScreenTarget}
							mainMonitorMode={isCompartmentMonitorIntegrated ? 'normal' : (isKmb ? mainMonitorMode : 'normal')}
							isMainMonitorWide={isKmb && !isCompartmentMonitorIntegrated && isMainMonitorWide}
							onToggleMainMonitorStyle={toggleMainMonitorStyle}
							isRouteMapOpen={isRouteMapOpen}
							onToggleRouteMap={toggleRouteMap}
							compartmentVariant={compartmentVariant}
							onCompartmentVariantChange={handleCompartmentVariantChange} />
					</section>
					</div>
					)}
				</div >

				{/* Footer section */}
				<Footer uiMode={uiMode} />
			</div>
		</>
	)
}

export default App
