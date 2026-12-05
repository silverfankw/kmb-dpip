import { shallowEqual, useSelector, useDispatch } from "react-redux"
import { getAppTextConfig } from '@components/sharedComponentConfig'
import { setDriverInfo } from "@store/userPreferenceSlice"

import { Input } from "@components"

export const DriverInfoInputGroup = () => {

	const { driverInfo, language } = useSelector(state => ({
		driverInfo: state.userPreference.driverInfo,
		language: state.userPreference.language,
	}), shallowEqual)
	const appText = getAppTextConfig(language)
	const dispatch = useDispatch()

	return (
		<>
			<Input
				id="driver-name-zh"
				placeholder={appText.driverInfoZhPlaceholder}
				maxLength={2}
				value={driverInfo?.nameZh}
				defaultValue={driverInfo?.nameZh}
				onChange={v => {
					dispatch(setDriverInfo({ nameZh: v }))
				}}
			/>
			<Input
				id="driver-name-en"
				style={"capitalize"}
				placeholder={appText.driverInfoEnPlaceholder}
				maxLength={10}
				value={driverInfo?.nameEn}
				defaultValue={driverInfo?.nameEn}
				onChange={v => {
					dispatch(setDriverInfo({ nameEn: v }))
				}}
			/>

			<Input id="driver-staff-number" placeholder={appText.staffNoPlaceholder}
				type="text"
				inputMode="numeric"
				pattern="[0-9]*"
				minLength={1}
				maxLength={6}
				value={driverInfo?.staffNo}
				onChange={v => {
					dispatch(setDriverInfo({ staffNo: v.replace(/\D/g, '').slice(0, 6) }))
				}}
			/>
		</>
	)
}
